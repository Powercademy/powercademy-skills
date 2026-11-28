#!/usr/bin/env node
/**
 * Powercademy Skills — workstation smoke test
 *
 * Executes the toolchain manifest the way setup-workstation does — check, then
 * install / upgrade / repair with the manifest's own command, refresh PATH,
 * re-check against the floor — and installs the marketplaces and plugins into
 * every runtime present. Proves the manifest's commands actually work on a real
 * machine, with no model in the loop. Built for throwaway CI VMs
 * (.github/workflows/fresh-machine.yml); it really installs things. On a real
 * machine, use --no-install (read-only) — or don't run it at all.
 *
 * Usage:
 *   node scripts/test/workstation-smoke.js [options]
 *     --workloads all | flows,canvas,…   (default: all)
 *     --variants <workload>=<a>+<b>       (default: each workload's default)
 *     --recommended                       include the recommended tier
 *     --no-install                        inventory and verify only
 *     --report <file>                     write the markdown report
 *
 * Exit 1 if any item ends neither ready nor legitimately skipped.
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
// The same read-only checks the workstation plugin's health report uses.
const tc = require(path.join(ROOT, "plugins/workstation/scripts/toolchain.js"));
const { OS, sh, osPick, cmdOf, runnable, checkTool, mcpNameFromCmd } = tc;
const manifest = tc.loadManifest();

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; };

const INSTALL = !flag("--no-install");
const CMD_TIMEOUT = 20 * 60 * 1000;

// Merge newly registered PATH entries into this process — append what's
// missing, never replace (replacing drops session-only entries such as the
// npm global bin an agent runtime was launched from) and never duplicate
// (Windows refuses environment blocks past 32,767 characters).
function refreshPath() {
  const sep = OS === "win" ? ";" : ":";
  let add;
  if (OS === "win") {
    const r = sh(`powershell -NoProfile -Command "[Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')"`);
    if (!r.ok) return;
    add = r.out.split(";");
  } else {
    add = [`${process.env.HOME}/.dotnet/tools`, "/opt/homebrew/bin", "/usr/local/bin", `${process.env.HOME}/.local/bin`];
  }
  const have = process.env.PATH.split(sep);
  const norm = (p) => p.replace(/[\\/]+$/, "").toLowerCase();
  const seen = new Set(have.map(norm));
  for (const p of add) if (p && !seen.has(norm(p))) { have.push(p); seen.add(norm(p)); }
  process.env.PATH = have.join(sep);
}

const byId = Object.fromEntries(manifest.items.map((i) => [i.id, i]));

// ── resolve the plan ──────────────────────────────────────────
function resolvePlan() {
  const wl = opt("--workloads", "all");
  const chosen = wl === "all" ? manifest.workloads.map((w) => w.id) : wl.split(",");
  const variantArg = Object.fromEntries((opt("--variants", "") || "").split(",").filter(Boolean).map((p) => { const [w, v] = p.split("="); return [w, v.split("+")]; }));
  const ids = new Set(manifest.items.filter((i) => i.tier === "bootstrap" || i.tier === "required").map((i) => i.id));
  for (const id of chosen) {
    const w = manifest.workloads.find((x) => x.id === id);
    if (!w) throw new Error(`unknown workload ${id}`);
    w.items.forEach((i) => ids.add(i));
    if (w.variants) for (const v of variantArg[id] || w.variants.default) w.variants.options[v].items.forEach((i) => ids.add(i));
  }
  if (flag("--recommended")) manifest.items.filter((i) => i.tier === "recommended").forEach((i) => ids.add(i.id));
  const add = (id) => { for (const d of byId[id]?.dependsOn || []) if (!ids.has(d)) { ids.add(d); add(d); } };
  [...ids].forEach(add);
  return { chosen, items: manifest.items.filter((i) => ids.has(i.id)) };
}

// ── tool items ────────────────────────────────────────────────
// The action setup-workstation would take for a check state: install, upgrade,
// or the named repair (whose optional setEnv is applied to this session too).
function actionFor(item, c) {
  if (c.state === "repair") {
    const rep = item.repair?.[c.repair];
    return { text: typeof rep === "string" ? rep : osPick(rep), setEnv: rep?.setEnv, label: `repair:${c.repair}` };
  }
  if (c.state === "outdated") return { text: item.update || osPick(item.install), label: "upgrade" };
  return { text: osPick(item.install), label: "install" };
}

function doTool(item) {
  if (item.platforms && !item.platforms.includes(OS)) return { status: "skip", note: `not for ${OS}` };
  if (item.runtimes && !forRuntimes(item).length) return { status: "skip", note: `only for ${item.runtimes.join("/")}` };
  if (item.runtimeAlternative && checkTool(byId[item.runtimeAlternative]).state === "ready" && checkTool(item).state !== "ready") return { status: "skip", note: `${item.runtimeAlternative} present` };
  let c = checkTool(item);
  if (c.state === "ready") return { status: "ready", note: c.version || "" };
  if (c.state === "noversion") return { status: "fail", note: `check ran but no version in output: ${c.out.slice(0, 120)}` };
  if (!INSTALL) return { status: "fail", note: c.state };
  const before = c.state + (c.version ? ` ${c.version}` : "");
  const steps = [];
  let last = { code: 0, out: "" };
  for (let i = 0; i < 3 && c.state !== "ready"; i++) {
    const a = actionFor(item, c);
    const cmd = cmdOf(a.text);
    if (steps.includes(a.label)) break; // same action again won't help
    if (!runnable(cmd)) return { status: "manual", note: `${c.state}; ${a.label} is manual on ${OS}: ${a.text || "(none)"}` };
    last = sh(cmd, { timeout: CMD_TIMEOUT });
    for (const [k, expr] of Object.entries(a.setEnv || {})) { const v = sh(expr); if (v.ok && v.out) process.env[k] = v.out.split("\n")[0]; }
    refreshPath();
    steps.push(a.label);
    c = checkTool(item);
  }
  if (c.state === "ready") return { status: "installed", note: `${before} → ${c.version || "ok"} via ${steps.join(" → ")}` };
  return { status: "fail", note: `${before}; tried ${steps.join(" → ")} (last exit ${last.code}); still ${c.state}${c.version ? " " + c.version : ""}. Last command said: ${last.out.split("\n").slice(-3).join(" ").slice(0, 300)} — check said: ${(c.out || "").split("\n").slice(0, 3).join(" ").slice(0, 300)}` };
}

// ── marketplaces, plugins, MCP per runtime ────────────────────
const runtimes = ["claude", "copilot"].filter((cli) => sh(`${cli} --version`).ok);
const pluginLists = {};
const listPlugins = (cli) => (pluginLists[cli] = sh(`${cli} plugin list`).out);
const forRuntimes = (item) => runtimes.filter((cli) => !item.runtimes || item.runtimes.includes(cli));

function doMarketplace(item) {
  const res = [];
  for (const cli of forRuntimes(item)) {
    if (!INSTALL) { res.push(sh(`${cli} plugin marketplace list`).out.includes(item.marketplace) ? `${cli} ✓` : `${cli} ✗ not registered`); continue; }
    const r = sh(`${cli} plugin marketplace add ${item.repo}`, { timeout: 300000 });
    res.push(r.ok || /already/i.test(r.out) ? `${cli} ✓` : `${cli} ✗ ${r.out.replace(/s+/g, " ").slice(0, 600)}`);
  }
  return { status: res.some((x) => x.includes("✗")) ? "fail" : runtimes.length ? "ready" : "skip", note: res.join(" · ") || "no runtime" };
}

function doPlugin(item) {
  const names = item.plugins || [item.plugin];
  const res = [];
  for (const cli of forRuntimes(item)) {
    for (const n of names) {
      const spec = `${n}@${item.marketplaceByRuntime?.[cli] || item.marketplace}`;
      if (INSTALL && !new RegExp(`\\b${n}\\b`).test(pluginLists[cli] ?? listPlugins(cli))) {
        const r = sh(cli === "claude" ? `claude plugin install ${spec} --scope user` : `copilot plugin install ${spec}`, { timeout: 300000 });
        if (!r.ok && !/already/i.test(r.out)) { res.push(`${cli} ✗ ${n}: ${r.out.replace(/s+/g, " ").slice(0, 600)}`); continue; }
        listPlugins(cli);
      }
      res.push(new RegExp(`\\b${n}\\b`).test(pluginLists[cli] ?? listPlugins(cli)) ? `${cli} ✓ ${n}` : `${cli} ✗ ${n} not listed after install`);
    }
  }
  return { status: res.some((x) => x.includes("✗")) ? "fail" : runtimes.length ? "ready" : "skip", note: res.join(" · ") || "no runtime" };
}

const mcpListed = (cli, name) => (cli === "claude" ? sh("claude mcp list", { timeout: 180000 }).out : sh("copilot mcp list").out).includes(name);

function doMcp(item, planPlugins) {
  const bundled = (item.bundledIn || []).filter((p) => planPlugins.has(p));
  if (bundled.length) return { status: "skip", note: `bundled by ${bundled.join(", ")}` };
  const res = [];
  for (const cli of forRuntimes(item)) {
    const cmd = cmdOf(item.install?.[cli]);
    // {environmentUrl}, {organization}: needs the user's own value — not on a throwaway VM.
    if (!runnable(cmd)) { res.push(`${cli} ✋ needs ${(item.needs || ["input"]).join(", ")}`); continue; }
    const name = mcpNameFromCmd(cmd);
    if (INSTALL && !mcpListed(cli, name)) {
      const r = sh(cmd, { timeout: 300000 });
      if (!r.ok && !/already exists/i.test(r.out)) { res.push(`${cli} ✗ \`${cmd}\`: ${r.out.slice(0, 160)}`); continue; }
    }
    res.push(mcpListed(cli, name) ? `${cli} ✓ ${name}` : `${cli} ✗ ${name} not listed after add`);
  }
  if (!res.length) return { status: "skip", note: "no runtime" };
  return { status: res.some((x) => x.includes("✗")) ? "fail" : res.every((x) => x.includes("✋")) ? "manual" : "ready", note: res.join(" · ") };
}

// Things the manifest says never to install: present means fail (and remove when installing).
function doAvoid(a) {
  const res = [];
  for (const cli of runtimes) {
    const text = cli === "claude" ? sh("claude mcp list", { timeout: 180000 }).out : sh("copilot mcp list").out;
    if (!new RegExp(a.mcpMatch, "i").test(text)) { res.push(`${cli} ✓ absent`); continue; }
    if (INSTALL) sh(a.remove[cli]);
    res.push(`${cli} ✗ present${INSTALL ? " (removal attempted)" : ""}`);
  }
  return { status: res.some((x) => x.includes("✗")) ? "fail" : "ready", note: res.join(" · ") || "no runtime" };
}

// ── main ──────────────────────────────────────────────────────
const plan = resolvePlan();
const planPlugins = new Set(plan.items.flatMap((i) => i.plugins || (i.plugin ? [i.plugin] : [])));
console.error(`OS ${OS} · runtimes: ${runtimes.join(", ") || "none"} · workloads: ${plan.chosen.join(", ")} · ${plan.items.length} items · install: ${INSTALL}`);

const order = (i) => (i.type === "marketplace" ? 1 : i.type === "plugin" ? 2 : i.type === "mcp" ? 3 : 0);
const rows = [];
for (const item of [...plan.items].sort((a, b) => order(a) - order(b))) {
  const t0 = Date.now();
  let r;
  const blockers = (item.dependsOn || []).filter((d) => ["manual", "fail", "blocked"].includes(rows.find((x) => x.id === d)?.status));
  try {
    r = blockers.length ? { status: "blocked", note: `needs ${blockers.join(", ")} first` }
      : item.type === "marketplace" ? doMarketplace(item)
      : item.type === "plugin" ? doPlugin(item)
      : item.type === "mcp" ? doMcp(item, planPlugins)
      : doTool(item);
  } catch (e) { r = { status: "fail", note: e.message }; }
  const secs = Math.round((Date.now() - t0) / 1000);
  rows.push({ id: item.id, tier: item.tier, ...r, secs });
  console.error(`${r.status.padEnd(9)} ${item.id} (${secs}s) ${r.note || ""}`);
}

for (const a of manifest.avoid || []) {
  const r = doAvoid(a);
  rows.push({ id: `avoid:${a.id}`, tier: "avoid", ...r, secs: 0 });
  console.error(`${r.status.padEnd(9)} avoid:${a.id} ${r.note}`);
}
{
  const au = require(path.join(ROOT, "plugins/workstation/scripts/marketplace-auto-update.js")).autoUpdate({ enable: INSTALL });
  const off = au.filter((x) => x.state === "off" || x.state === "unreadable");
  const r = { status: off.length ? "fail" : "ready", note: au.map((x) => `${x.cli} ${x.marketplace} ${x.state}`).join(" · ") || "no marketplaces registered" };
  rows.push({ id: "marketplace-auto-update", tier: "required", ...r, secs: 0 });
  console.error(`${r.status.padEnd(9)} marketplace-auto-update ${r.note}`);
}

const icon = { ready: "✅", installed: "🆕", skip: "➖", manual: "✋", blocked: "⏸", fail: "❌" };
const count = (s) => rows.filter((r) => r.status === s).length;
const report = [
  `## Workstation smoke — ${OS}`,
  "",
  `Runtimes: ${runtimes.join(", ") || "none"} · workloads: ${plan.chosen.join(", ")} · ${rows.length} items`,
  "",
  `✅ ready ${count("ready")} · 🆕 installed ${count("installed")} · ✋ manual ${count("manual")} · ⏸ blocked ${count("blocked")} · ➖ skipped ${count("skip")} · ❌ failed ${count("fail")}`,
  "",
  "| | Item | Tier | Detail | s |",
  "|---|---|---|---|---|",
  ...rows.map((r) => `| ${icon[r.status]} | \`${r.id}\` | ${r.tier} | ${(r.note || "").replace(/\|/g, "\\|").replace(/\n/g, " ")} | ${r.secs} |`),
  "",
].join("\n");
console.log(report);
const rf = opt("--report", null);
if (rf) fs.writeFileSync(rf, report);
process.exit(count("fail") ? 1 : 0);
