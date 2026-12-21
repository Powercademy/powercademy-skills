#!/usr/bin/env node
/**
 * Powercademy licensing — are the licensing facts still current?
 *
 * Read-only. Asks Microsoft whether each source behind the facts in
 * ../shared/licensing-facts.json has changed since the facts were verified
 * against it: one HEAD request per licensing guide (nothing downloaded), and
 * one small page fetch per Microsoft Learn page.
 *
 *   node <plugin>/scripts/licensing-freshness.js [--json]
 *
 * For each source it prints one of:
 *   current   the facts match what Microsoft is serving
 *   NEWER     Microsoft has changed the source — verify a claim live before stating it
 *   unknown   couldn't reach Microsoft — say so, and treat the facts as possibly stale
 *
 * Exit code is always 0: this informs an answer, it never blocks one.
 */

const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const doc = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "shared", "licensing-facts.json"), "utf8"));
const TIMEOUT = () => AbortSignal.timeout(20000);
const fail = (id, s, e) => ({ id, name: s.name, state: "unknown", detail: e.name === "TimeoutError" ? "timed out" : e.message });

async function checkGuide(id, s) {
  try {
    const r = await fetch(s.url, { method: "HEAD", redirect: "follow", signal: TIMEOUT() });
    if (!r.ok) return { id, name: s.name, state: "unknown", detail: `HTTP ${r.status}` };
    const served = r.headers.get("last-modified");
    if (!served || !s.lastModified) return { id, name: s.name, state: "unknown", detail: "no modification date to compare" };
    const newer = new Date(served).getTime() > new Date(s.lastModified).getTime();
    return { id, name: s.name, state: newer ? "NEWER" : "current", edition: `${s.edition} edition`, served, url: s.url };
  } catch (e) { return fail(id, s, e); }
}

// Same fingerprint the licensing watch records: the page's markdown body, front matter removed.
async function checkLearn(id, s) {
  try {
    const r = await fetch(s.url, { headers: { Accept: "text/markdown" }, redirect: "follow", signal: TIMEOUT() });
    if (!r.ok) return { id, name: s.name, state: "unknown", detail: `HTTP ${r.status}` };
    const md = await r.text();
    const fm = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
    const body = (fm ? md.slice(fm[0].length) : md).replace(/\r\n/g, "\n");
    const sha = crypto.createHash("sha256").update(body).digest("hex");
    const updated = fm && fm[1].match(/^updated_at:\s*(\S+)/m);
    return { id, name: `Microsoft Learn: ${s.name}`, state: sha === s.sha256 ? "current" : "NEWER", edition: s.edition, served: updated ? updated[1].slice(0, 10) : "recently", url: s.url };
  } catch (e) { return fail(id, s, e); }
}

(async () => {
  const results = await Promise.all(Object.entries(doc.sources).map(([id, s]) => (s.type === "learn" ? checkLearn(id, s) : checkGuide(id, s))));
  if (process.argv.includes("--json")) { console.log(JSON.stringify({ lastVerified: doc.lastVerified, results }, null, 2)); return; }
  for (const r of results) {
    if (r.state === "current") console.log(`current  ${r.name} — facts match (${r.edition})`);
    else if (r.state === "NEWER") console.log(`NEWER    ${r.name} — Microsoft changed it (${r.served}); the facts are from ${r.edition}. Verify against ${r.url} before stating a fact from this source.`);
    else console.log(`unknown  ${r.name} — couldn't check (${r.detail}); facts were last verified ${doc.lastVerified}`);
  }
})();
