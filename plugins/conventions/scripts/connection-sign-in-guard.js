#!/usr/bin/env node
/**
 * Stops a silent freeze: Microsoft's Power Automate tools (the flowagent MCP
 * server) sign in to connections separately from the Azure CLI. When no such
 * sign-in is saved, the first connection call opens a browser window and waits
 * for it with no time limit and no message. This PreToolUse hook spots that
 * case and refuses the call with an explanation the agent can pass on.
 *
 * - Reads only whether a sign-in is saved. Never prints or sends its contents.
 * - An optional safety net: flow-conventions works without it, and on any
 *   doubt or error the call goes ahead as if the hook weren't installed.
 *
 * To sign in on purpose, once the user has agreed:
 *   node connection-sign-in-guard.js --allow-sign-in
 * lets the next connection call through (once, within five minutes).
 *
 * Checked against power-automate plugin 3.2.15.
 */
const fs = require("fs");
const os = require("os");
const path = require("path");

const ALLOW_MS = 5 * 60 * 1000;
const ALWAYS = /(list_connections|test_connection|fix_connection|delete_connection|pick_or_create_connection|resolve_refs|preflight_flow)$/;
const allowFile = () => path.join(os.tmpdir(), "powercademy-allow-connection-sign-in");
const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));

function needsSignIn(tool, input = {}) {
  if (!/flowagent/.test(tool)) return false;
  if (ALWAYS.test(tool)) return true;
  // These look a connection up only in some cases.
  if (/resolve_params$/.test(tool)) return !input.connection;
  if (/scaffold_flow$/.test(tool)) return Boolean(input.env);
  return false;
}

function cacheDir(env, platform) {
  if (env.FLOWAGENT_MSAL_CACHE_DIR) return env.FLOWAGENT_MSAL_CACHE_DIR;
  const home = os.homedir();
  if (platform === "win32") return path.join(env.LOCALAPPDATA || path.join(home, "AppData", "Local"), "flowagent", "msal-cache");
  if (platform === "darwin") return path.join(home, "Library", "Caches", "flowagent", "msal-cache");
  return path.join(env.XDG_CACHE_HOME || path.join(home, ".cache"), "flowagent", "msal-cache");
}

// The tools keep one sign-in file per tenant, named after the tenant the
// Azure CLI is on. A sign-in for another tenant doesn't help.
function activeTenant(env) {
  try {
    const subs = readJson(path.join(env.AZURE_CONFIG_DIR || path.join(os.homedir(), ".azure"), "azureProfile.json")).subscriptions || [];
    return (subs.find((s) => s.isDefault) || subs[0] || {}).tenantId || null;
  } catch {
    return null;
  }
}

function hasSavedSignIn(env = process.env, platform = process.platform) {
  if (/^(1|true)$/.test(env.FLOWAGENT_DISABLE_MSAL_CACHE || "")) return true; // never saved to disk: can't tell
  const dir = cacheDir(env, platform);
  if (!fs.existsSync(dir)) return false;
  const tenant = env.PA_TENANT_ID || activeTenant(env);
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.startsWith("@") && (!tenant || f === `${tenant}.json`))
    .some((f) => Object.keys(readJson(path.join(dir, f)).Account || {}).length > 0);
}

function takeAllowance() {
  try {
    const fresh = Date.now() - fs.statSync(allowFile()).mtimeMs < ALLOW_MS;
    fs.unlinkSync(allowFile());
    return fresh;
  } catch {
    return false;
  }
}

function reason() {
  const script = __filename.replace(/\\/g, "/");
  return [
    "Not run: Power Automate has no saved connection sign-in on this computer, so this call would open a browser window and wait for it with no message.",
    "Tell the user this now. Don't retry the call.",
    `If they're at this computer and agree to sign in, run: node "${script}" --allow-sign-in - tell them to expect a Microsoft sign-in window, then make the call again.`,
    "If they're away, list connections read-only through the Azure sign-in instead: see 'Connection sign-in' in shared/microsoft-refs.md of the conventions plugin (flow-conventions skill).",
  ].join(" ");
}

function decide(event, env = process.env, platform = process.platform) {
  const tool = event.tool_name || event.toolName || "";
  if (!needsSignIn(tool, event.tool_input || event.toolArgs || {})) return null;
  if (hasSavedSignIn(env, platform) || takeAllowance()) return null;
  return reason();
}

function main() {
  try {
    const why = decide(JSON.parse(fs.readFileSync(0, "utf8")));
    if (!why) return;
    const answer = { permissionDecision: "deny", permissionDecisionReason: why };
    // Copilot CLI reads the decision at the top level, Claude Code inside
    // hookSpecificOutput.
    const copilot = process.env.COPILOT_HOOK_DIR || process.env.COPILOT_PROJECT_DIR || process.env.COPILOT_PLUGIN_ROOT;
    process.stdout.write(JSON.stringify(copilot ? answer : { hookSpecificOutput: { hookEventName: "PreToolUse", ...answer } }));
  } catch {
    // Fail open: a broken check must never block the user's work.
  }
}

if (require.main === module) {
  if (process.argv.includes("--allow-sign-in")) {
    fs.writeFileSync(allowFile(), "");
    console.log("The next Power Automate connection call may open a sign-in window (allowed once, for five minutes).");
  } else {
    main();
  }
}

module.exports = { main, decide, hasSavedSignIn, needsSignIn, allowFile };
