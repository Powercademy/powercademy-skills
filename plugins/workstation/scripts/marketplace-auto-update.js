#!/usr/bin/env node
/**
 * Powercademy workstation — marketplace auto-update.
 *
 * Neither runtime's `plugin marketplace add` turns on auto-update for a
 * marketplace it doesn't ship with, so plugins quietly fall behind. This sets
 * it for the marketplaces listed in the toolchain manifest's `autoUpdate`,
 * in every runtime present, for the ones that are registered:
 *
 *   Claude Code  ~/.claude/plugins/known_marketplaces.json   <name>.autoUpdate
 *   Copilot CLI  ~/.copilot/settings.json   extraKnownMarketplaces.<name>.autoUpdate
 *
 * (The same fields Microsoft's power-platform-skills installer sets; Copilot
 * CLI documents its field under `copilot help config` → autoUpdate.)
 *
 * Usage:
 *   node <plugin>/scripts/marketplace-auto-update.js            report only
 *   node <plugin>/scripts/marketplace-auto-update.js --enable   turn it on
 *   add --json for machine-readable output
 *
 * Exit 1 (report mode) if a registered marketplace doesn't auto-update.
 */

const fs = require("fs");
const os = require("os");
const path = require("path");
const tc = require("./toolchain");

const ENABLE = process.argv.includes("--enable");
const JSON_OUT = process.argv.includes("--json");
const names = tc.loadManifest().autoUpdate?.marketplaces || [];
const HOME = os.homedir();

const files = {
  claude: { file: path.join(HOME, ".claude", "plugins", "known_marketplaces.json"), entries: (d) => d },
  copilot: { file: path.join(HOME, ".copilot", "settings.json"), entries: (d) => d.extraKnownMarketplaces },
};

// Copilot's files may carry `//` comment lines; drop whole-line comments only.
const parse = (text) => JSON.parse(text.split(/\r?\n/).filter((l) => !/^\s*\/\//.test(l)).join("\n"));

function autoUpdate({ enable = false } = {}) {
  const results = [];
  for (const [cli, { file, entries }] of Object.entries(files)) {
    if (!tc.sh(`${cli} --version`).ok) continue;
    let data;
    try { data = parse(fs.readFileSync(file, "utf8")); } catch (e) {
      results.push({ cli, marketplace: "*", state: "unreadable", note: `${file}: ${e.code || e.message}` });
      continue;
    }
    const map = entries(data) || {};
    let changed = false;
    for (const n of names) {
      if (!map[n]) continue; // not registered in this runtime — nothing to do
      if (map[n].autoUpdate === true) { results.push({ cli, marketplace: n, state: "on" }); continue; }
      if (enable) { map[n].autoUpdate = true; changed = true; results.push({ cli, marketplace: n, state: "enabled" }); }
      else results.push({ cli, marketplace: n, state: "off" });
    }
    if (changed) {
      fs.copyFileSync(file, `${file}.bak`);
      fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    }
  }

  return results;
}

module.exports = { autoUpdate };

if (require.main === module) {
  const results = autoUpdate({ enable: ENABLE });
  if (JSON_OUT) console.log(JSON.stringify(results));
  else for (const r of results) console.log(`${r.cli.padEnd(8)} ${r.marketplace.padEnd(28)} ${r.state}${r.note ? ` — ${r.note}` : ""}`);
  process.exit(!ENABLE && results.some((r) => r.state === "off") ? 1 : 0);
}
