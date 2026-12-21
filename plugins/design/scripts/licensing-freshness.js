#!/usr/bin/env node
/**
 * Powercademy design — are the licensing facts still current?
 *
 * Read-only. Asks Microsoft's servers (one HEAD request per guide, nothing
 * downloaded) whether each licensing guide has changed since the facts in
 * ../shared/licensing-facts.json were verified against it.
 *
 *   node <plugin>/scripts/licensing-freshness.js [--json]
 *
 * For each guide it prints one of:
 *   current   the facts match the edition Microsoft is serving
 *   NEWER     Microsoft has published a newer guide — verify a claim live before stating it
 *   unknown   couldn't reach Microsoft — say so, and treat the facts as possibly stale
 *
 * Exit code is always 0: this informs an answer, it never blocks one.
 */

const fs = require("fs");
const path = require("path");

const doc = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "shared", "licensing-facts.json"), "utf8"));

async function check(id, g) {
  try {
    const r = await fetch(g.url, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(20000) });
    if (!r.ok) return { id, name: g.name, state: "unknown", detail: `HTTP ${r.status}` };
    const served = r.headers.get("last-modified");
    if (!served || !g.lastModified) return { id, name: g.name, state: "unknown", detail: "no modification date to compare" };
    const newer = new Date(served).getTime() > new Date(g.lastModified).getTime();
    return { id, name: g.name, state: newer ? "NEWER" : "current", edition: g.edition, factsFrom: g.lastModified, served, url: g.url };
  } catch (e) {
    return { id, name: g.name, state: "unknown", detail: e.name === "TimeoutError" ? "timed out" : e.message };
  }
}

(async () => {
  const results = await Promise.all(Object.entries(doc.guides).map(([id, g]) => check(id, g)));
  if (process.argv.includes("--json")) { console.log(JSON.stringify({ lastVerified: doc.lastVerified, results }, null, 2)); return; }
  for (const r of results) {
    if (r.state === "current") console.log(`current  ${r.name} — facts match the ${r.edition} edition`);
    else if (r.state === "NEWER") console.log(`NEWER    ${r.name} — Microsoft's guide changed on ${r.served}; the facts are from the ${r.edition} edition. Verify against ${r.url} or Microsoft Learn before stating a fact from this guide.`);
    else console.log(`unknown  ${r.name} — couldn't check (${r.detail}); facts were last verified ${doc.lastVerified}`);
  }
})();
