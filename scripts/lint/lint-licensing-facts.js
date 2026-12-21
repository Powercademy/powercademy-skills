#!/usr/bin/env node
/**
 * Offline shape check for plugins/licensing/shared/licensing-facts.json — runs in
 * lint. It can't tell whether a fact is true (scripts/watch/licensing-watch.js
 * --verify does that against the live sources); it makes sure no fact can ship
 * without a source and checkable evidence.
 */
const path = require("path");
const doc = require(path.resolve(__dirname, "..", "..", "plugins", "licensing", "shared", "licensing-facts.json"));

const errors = [];
const KINDS = new Set(["price", "rate", "entitlement", "rule", "capacity", "change"]);
const URLS = { guide: /^https:\/\/go\.microsoft\.com\/fwlink\//, learn: /^https:\/\/learn\.microsoft\.com\/en-us\// };
const ids = new Set();

for (const [id, s] of Object.entries(doc.sources || {})) {
  if (!URLS[s.type]) { errors.push(`source ${id}: type must be guide or learn`); continue; }
  for (const k of ["name", "url", "edition", "lastModified", "sha256"]) if (!s[k]) errors.push(`source ${id}: missing ${k}`);
  if (s.url && !URLS[s.type].test(s.url)) errors.push(`source ${id}: a ${s.type} url must match ${URLS[s.type]}`);
  if (s.sha256 && !/^[0-9a-f]{64}$/.test(s.sha256)) errors.push(`source ${id}: sha256 is not a real fingerprint (was a rehearsal committed?)`);
}
if (!Object.keys(doc.sources || {}).length) errors.push("no sources");
for (const key of Object.keys(doc.coverage || {})) if (key !== "learn" && !doc.sources?.[key]) errors.push(`coverage: "${key}" is not a source`);
for (const [id, s] of Object.entries(doc.sources || {})) if (!doc.coverage?.[s.type === "learn" ? "learn" : id]) errors.push(`source ${id}: no coverage note`);

for (const f of doc.facts || []) {
  const at = `fact ${f.id || "(no id)"}`;
  if (!f.id || !/^[a-z0-9-]+$/.test(f.id)) errors.push(`${at}: id must be kebab-case`);
  if (ids.has(f.id)) errors.push(`${at}: duplicate id`);
  ids.add(f.id);
  if (!doc.sources?.[f.source]) errors.push(`${at}: unknown source "${f.source}"`);
  if (!KINDS.has(f.kind)) errors.push(`${at}: kind must be one of ${[...KINDS].join(", ")}`);
  for (const k of ["topic", "where", "claim"]) if (!f[k] || typeof f[k] !== "string") errors.push(`${at}: missing ${k}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.verified || "")) errors.push(`${at}: verified must be a date`);
  if (/\u2014/.test(f.claim || "")) errors.push(`${at}: no em dashes in claims (they are quoted to clients)`);
  if (f.manual) {
    if (!f.manualNote) errors.push(`${at}: manual facts need a manualNote saying what a person must check`);
    if (f.kind === "price") errors.push(`${at}: a price can't be a manual fact — prices must be evidenced`);
    continue;
  }
  if (!Array.isArray(f.evidence) || !f.evidence.length) { errors.push(`${at}: no evidence`); continue; }
  for (const group of f.evidence) {
    if (!Array.isArray(group) || !group.length || group.some((t) => typeof t !== "string" || t.trim().length < 2)) errors.push(`${at}: each evidence group is a list of non-empty strings`);
    // Evidence is names, numbers and key phrases — not passages of Microsoft's text.
    else if (group.some((t) => t.length > 110)) errors.push(`${at}: evidence token over 110 characters — use a shorter name, number or phrase`);
  }
  // Every number a consumption rate claims (credits per call, per minute, per 1,000 tokens)
  // must be checked too. Whole numbers only match whole: "1" is not evidenced by "10" or "0.1".
  if (f.kind === "rate") {
    const numbers = (s) => s.replace(/\b(Microsoft|Dynamics|Office|Windows|Agent) 365\b/g, "").match(/\d(?:[\d,]*\d)?(?:\.\d+)?/g) || [];
    const evidenced = new Set(numbers(f.evidence.flat().join(" ")));
    for (const n of numbers(f.claim)) if (!evidenced.has(n)) errors.push(`${at}: claim says ${n} but no evidence token contains it`);
  }
  // Every dollar figure a price claims must be something the source is checked for.
  if (f.kind === "price") {
    const evidenceText = f.evidence.flat().join(" ");
    for (const amount of f.claim.match(/\$\d(?:[\d,]*\d)?(?:\.\d+)?/g) || []) if (!evidenceText.includes(amount)) errors.push(`${at}: claim says ${amount} but no evidence token contains it`);
  }
}

if (errors.length) { console.error(errors.map((e) => `✗ ${e}`).join("\n")); process.exit(1); }
const n = (t) => Object.values(doc.sources).filter((s) => s.type === t).length;
console.log(`✓ licensing facts: ${doc.facts.length} fact(s) from ${n("guide")} guide(s) and ${n("learn")} Microsoft Learn page(s), all sourced`);
