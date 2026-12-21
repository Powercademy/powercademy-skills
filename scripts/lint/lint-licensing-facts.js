#!/usr/bin/env node
/**
 * Offline shape check for plugins/design/shared/licensing-facts.json — runs in
 * lint. It can't tell whether a fact is true (scripts/watch/licensing-watch.js
 * --verify does that against the live guides); it makes sure no fact can ship
 * without a source and checkable evidence.
 */
const path = require("path");
const doc = require(path.resolve(__dirname, "..", "..", "plugins", "design", "shared", "licensing-facts.json"));

const errors = [];
const KINDS = new Set(["price", "entitlement", "rule", "capacity", "change"]);
const ids = new Set();

for (const [id, g] of Object.entries(doc.guides || {})) {
  for (const k of ["name", "url", "edition", "lastModified", "sha256"]) if (!g[k]) errors.push(`guide ${id}: missing ${k}`);
  if (g.url && !/^https:\/\/go\.microsoft\.com\/fwlink\//.test(g.url)) errors.push(`guide ${id}: url must be a Microsoft fwlink`);
  if (g.sha256 && !/^[0-9a-f]{64}$/.test(g.sha256)) errors.push(`guide ${id}: sha256 is not a real fingerprint (was a rehearsal committed?)`);
  if (!doc.coverage?.[id]) errors.push(`guide ${id}: no coverage note`);
}

for (const f of doc.facts || []) {
  const at = `fact ${f.id || "(no id)"}`;
  if (!f.id || !/^[a-z0-9-]+$/.test(f.id)) errors.push(`${at}: id must be kebab-case`);
  if (ids.has(f.id)) errors.push(`${at}: duplicate id`);
  ids.add(f.id);
  if (!doc.guides?.[f.guide]) errors.push(`${at}: unknown guide "${f.guide}"`);
  if (!KINDS.has(f.kind)) errors.push(`${at}: kind must be one of ${[...KINDS].join(", ")}`);
  for (const k of ["topic", "where", "claim"]) if (!f[k] || typeof f[k] !== "string") errors.push(`${at}: missing ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.verified || "")) errors.push(`${at}: verified must be a date`);
  if (/\u2014/.test(f.claim || "")) errors.push(`${at}: no em dashes in claims (they are quoted to clients)`);
  if (f.manual) {
    if (!f.manualNote) errors.push(`${at}: manual facts need a manualNote saying what a person must check`);
    continue;
  }
  if (!Array.isArray(f.evidence) || !f.evidence.length) { errors.push(`${at}: no evidence`); continue; }
  for (const group of f.evidence) {
    if (!Array.isArray(group) || !group.length || group.some((t) => typeof t !== "string" || t.trim().length < 2)) errors.push(`${at}: each evidence group is a list of non-empty strings`);
    // Evidence is names and numbers, not Microsoft's prose.
    else if (group.some((t) => t.length > 110)) errors.push(`${at}: evidence token over 110 characters — use a shorter name or number`);
  }
  // Every dollar figure a price claims must be something the guide is checked for.
  if (f.kind === "price") {
    const evidenceText = f.evidence.flat().join(" ");
    for (const amount of f.claim.match(/\$\d(?:[\d,]*\d)?(?:\.\d+)?/g) || []) if (!evidenceText.includes(amount)) errors.push(`${at}: claim says ${amount} but no evidence token contains it`);
  }
}

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join("\n")); process.exit(1); }
console.log(`✓ licensing facts: ${doc.facts.length} fact(s), ${Object.keys(doc.guides).length} guide(s), all sourced`);
