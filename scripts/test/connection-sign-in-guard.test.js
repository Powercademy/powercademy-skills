#!/usr/bin/env node
/**
 * Tests for plugins/conventions/scripts/connection-sign-in-guard.js — uses
 * throwaway folders, never the real sign-in. CI runs it in lint.
 */
const assert = require("assert");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guard-test-"));
os.tmpdir = () => tmp; // keeps the one-time allowance out of the real temp folder
const PLUGIN = path.join(__dirname, "..", "..", "plugins", "conventions");
const g = require(path.join(PLUGIN, "scripts", "connection-sign-in-guard.js"));

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`✓ ${name}`); };
const cache = path.join(tmp, "cache");
const azure = path.join(tmp, "azure");
fs.mkdirSync(cache);
fs.mkdirSync(azure);
fs.writeFileSync(path.join(azure, "azureProfile.json"), "\uFEFF" + JSON.stringify({ subscriptions: [{ tenantId: "other" }, { tenantId: "t1", isDefault: true }] }));
const env = { FLOWAGENT_MSAL_CACHE_DIR: cache, AZURE_CONFIG_DIR: azure };
const CLAUDE = "mcp__plugin_power-automate_flowagent__list_connections";
const COPILOT = "flowagent-list_connections";
const ask = (tool, input) => g.decide({ tool_name: tool, tool_input: input }, env);
const save = (name, data) => fs.writeFileSync(path.join(cache, name), JSON.stringify(data));

test("nothing saved: refused in both runtimes' tool names", () => {
  assert.match(ask(CLAUDE), /no saved connection sign-in/);
  assert.match(ask(COPILOT), /no saved connection sign-in/);
});
test("a preferred account is not a sign-in", () => {
  save("@preferred-account.json", { username: "user@contoso.com" });
  assert.ok(ask(CLAUDE));
});
test("a sign-in for another tenant, or an empty one, doesn't count", () => {
  save("other.json", { Account: { a: {} } });
  save("t1.json", { Account: {} });
  assert.ok(ask(CLAUDE));
});
test("tools that don't need the sign-in go through", () => {
  for (const t of ["flowagent-list_accounts", "flowagent-get_flow", "flowagent-validate_flow", "dataverse-list_connections"]) assert.strictEqual(ask(t), null, t);
  assert.strictEqual(ask("flowagent-resolve_params", { connection: "c1" }), null);
  assert.ok(ask("flowagent-resolve_params", {}));
});
test("agreeing to sign in lets exactly one call through", () => {
  fs.writeFileSync(g.allowFile(), "");
  assert.strictEqual(ask(CLAUDE), null);
  assert.ok(ask(CLAUDE));
});
test("a saved sign-in goes through", () => {
  save("t1.json", { Account: { a: { username: "user@contoso.com" } } });
  assert.strictEqual(ask(CLAUDE), null);
  fs.unlinkSync(path.join(cache, "t1.json"));
});

const { hooks } = JSON.parse(fs.readFileSync(path.join(PLUGIN, "hooks", "hooks.json"), "utf8"));
const entry = hooks.PreToolUse[0];
const runHook = (input, extra) =>
  spawnSync(process.platform === "win32" ? "bash" : "sh", ["-c", entry.hooks[0].command], {
    input, encoding: "utf8", env: { ...process.env, COPILOT_HOOK_DIR: "", COPILOT_PROJECT_DIR: "", COPILOT_PLUGIN_ROOT: "", PLUGIN_ROOT: "", CLAUDE_PLUGIN_ROOT: PLUGIN, ...env, ...extra },
  });
const event = JSON.stringify({ tool_name: CLAUDE, tool_input: {} });

test("the matcher covers both runtimes' tool names", () => {
  const whole = new RegExp(`^(?:${entry.matcher})$`);
  assert.ok(whole.test(CLAUDE) && whole.test(COPILOT));
  assert.ok(!whole.test("flowagent-list_accounts"));
});
test("the hook command answers in each runtime's format", () => {
  const claude = JSON.parse(runHook(event).stdout);
  assert.strictEqual(claude.hookSpecificOutput.permissionDecision, "deny");
  const copilot = JSON.parse(runHook(event, { CLAUDE_PLUGIN_ROOT: "", PLUGIN_ROOT: PLUGIN, COPILOT_HOOK_DIR: "x" }).stdout);
  assert.strictEqual(copilot.permissionDecision, "deny");
});
test("bad input never blocks the call", () => {
  const r = runHook("not json");
  assert.strictEqual(r.status, 0);
  assert.strictEqual(r.stdout, "");
});

fs.rmSync(tmp, { recursive: true, force: true });
console.log(`\n${passed} passed`);
