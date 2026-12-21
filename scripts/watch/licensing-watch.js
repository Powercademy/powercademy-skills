#!/usr/bin/env node
/**
 * Powercademy Skills — licensing watch
 *
 * Keeps the licensing facts honest against Microsoft's sources: the licensing
 * guides (Power Platform, Dynamics 365, Copilot Studio, Copilot Credits — PDFs) and the
 * Microsoft Learn licensing pages. No model in the loop.
 *
 * For each source in plugins/licensing/shared/licensing-facts.json it fetches the
 * current version, fingerprints it, gets its text, and checks every fact's
 * evidence.
 *
 *   node scripts/watch/licensing-watch.js                 watch: has a source changed? which facts fail?
 *   node scripts/watch/licensing-watch.js --verify        check every fact; exit 1 if any fails
 *   node scripts/watch/licensing-watch.js --accept        all facts pass → record the current versions as the baseline
 *
 * Options:
 *   --work-dir <dir>     where downloads and extracted text go (default .licensing-work, git-ignored)
 *   --from-dir <dir>     use the files an earlier run left there instead of downloading
 *   --report-file <f>    also write the markdown report
 *   --bump               with --accept: bump the licensing plugin's patch version (it ships the facts)
 *   --rehearse           age the facts on disk (one source looks old, two prices are wrong) to
 *                        rehearse the whole update pipeline; never commit the result as-is
 *
 * Watch mode exits 0 and writes `actionable=true|false` to $GITHUB_OUTPUT, plus
 * <work-dir>/change.json for whoever updates the facts (see the repo skill
 * update-licensing-facts). Guides need `pdftotext` (poppler-utils).
 */

const fs = require("fs");
const path = require("path");
const lib = require("./licensing-lib");

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n, d) => { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; };
const WORK = path.resolve(opt("--work-dir", path.join(lib.ROOT, ".licensing-work")));
const FROM = opt("--from-dir", null);
const today = new Date().toISOString().slice(0, 10);

function rehearse(doc) {
  const s = Object.keys(doc.sources)[0];
  doc.sources[s].sha256 = "rehearsal";
  doc.sources[s].edition = "rehearsal (pretend this is last month's edition)";
  const swap = (id, from, to) => {
    const f = doc.facts.find((x) => x.id === id);
    if (!f) throw new Error(`rehearsal fact ${id} not found`);
    f.claim = f.claim.split(from).join(to);
    f.evidence = f.evidence.map((grp) => grp.map((t) => t.split(from).join(to)));
  };
  swap("power-apps-premium-price", "$20", "$18");
  swap("copilot-credit-payg-price", "$0.01", "$0.02");
  lib.writeJson(lib.FACTS_FILE, doc);
}

// A licensing guide: a PDF behind a stable Microsoft link.
async function readGuide(id, s, dir, earlier) {
  const pdf = path.join(dir, `${id}.pdf`);
  let lastModified = earlier?.lastModified || s.lastModified || null;
  if (!FROM) lastModified = (await lib.download(s.url, pdf)).lastModified;
  else if (!fs.existsSync(pdf)) throw new Error(`${pdf} not found`);
  const { layout, raw } = lib.extract(pdf);
  fs.writeFileSync(path.join(WORK, `${id}.layout.txt`), layout);
  fs.writeFileSync(path.join(WORK, `${id}.raw.txt`), raw);
  const edition = lib.editionOf(layout) || lib.editionOf(raw);
  return {
    sha256: lib.sha256(pdf), edition, lastModified, toc: lib.tocOf(layout),
    changeLog: lib.changeLogFor(layout, edition),
    texts: [lib.norm(layout), lib.norm(raw)],
    files: { layout: `${id}.layout.txt`, raw: `${id}.raw.txt` },
  };
}

// A Microsoft Learn page, fetched as the markdown Learn serves for it.
async function readLearn(id, s, dir) {
  const file = path.join(dir, `${id}.md`);
  if (!FROM) fs.writeFileSync(file, await lib.fetchLearn(s.url));
  else if (!fs.existsSync(file)) throw new Error(`${file} not found`);
  const md = fs.readFileSync(file, "utf8");
  if (FROM && path.resolve(dir) !== WORK) fs.writeFileSync(path.join(WORK, `${id}.md`), md);
  const p = lib.learnParts(md);
  return {
    sha256: p.sha256, edition: p.updatedAt ? `updated ${p.updatedAt}` : null, lastModified: p.updatedAt, toc: p.headings,
    changeLog: [], texts: [lib.norm(p.body)], files: { markdown: `${id}.md` },
  };
}

async function main() {
  let doc = lib.readJson(lib.FACTS_FILE);
  if (flag("--rehearse")) { rehearse(doc); doc = lib.readJson(lib.FACTS_FILE); }
  const snapshot = lib.readJson(lib.SNAPSHOT_FILE, { sources: {} });
  snapshot.sources = snapshot.sources || {};
  fs.mkdirSync(WORK, { recursive: true });
  const dir = FROM ? path.resolve(FROM) : WORK;
  // With --from-dir, an earlier run's change.json remembers when each guide was last modified.
  const earlier = FROM ? lib.readJson(path.join(dir, "change.json"), { sources: {} }) : { sources: {} };

  const sources = {};
  for (const [id, s] of Object.entries(doc.sources)) {
    const read = s.type === "learn" ? await readLearn(id, s, dir) : await readGuide(id, s, dir, earlier.sources?.[id]);
    const before = snapshot.sources[id]?.toc || [];
    sources[id] = {
      ...read, type: s.type, name: s.name, url: s.url,
      changed: read.sha256 !== s.sha256,
      was: { edition: s.edition || null, sha256: s.sha256 || null },
      headingsAdded: before.length ? read.toc.filter((h) => !before.includes(h)) : [],
      headingsRemoved: before.filter((h) => !read.toc.includes(h)),
    };
  }

  const failing = [];
  const manual = [];
  for (const f of doc.facts) {
    if (f.manual) { manual.push({ id: f.id, source: f.source, changed: sources[f.source].changed, check: f.manualNote }); continue; }
    const r = lib.verifyFact(f, sources[f.source].texts);
    if (!r.ok) failing.push({ id: f.id, source: f.source, claim: f.claim, where: f.where, failedEvidence: r.failed });
  }
  const changed = Object.entries(sources).filter(([, s]) => s.changed);
  const manualDue = manual.filter((m) => m.changed);

  // ── report ──────────────────────────────────────────────────
  const lines = [];
  lines.push(changed.length ? `## Licensing sources changed` : `## Licensing sources: no change`, "");
  for (const s of Object.values(sources)) {
    const kind = s.type === "learn" ? "Microsoft Learn" : "guide";
    lines.push(`- **${s.name}** (${kind}) — ${s.changed ? `**changed**: ${s.was.edition || "no baseline"} → ${s.edition}` : `${s.edition}, unchanged`} ([open](${s.url}))`);
    if (s.changed) {
      if (s.headingsAdded.length) lines.push(`  - New headings: ${s.headingsAdded.map((h) => `\`${h}\``).join(", ")}`);
      if (s.headingsRemoved.length) lines.push(`  - Removed headings: ${s.headingsRemoved.map((h) => `\`${h}\``).join(", ")}`);
      if (s.changeLog.length) lines.push(`  - Microsoft's change log for ${s.edition} (see the guide's change-log appendix for the full table):`, ...s.changeLog.map((l) => `    - ${l}`));
    }
  }
  lines.push("", `### Facts: ${doc.facts.length - failing.length - manual.length} verified, ${failing.length} failing, ${manual.length} checked by a person`, "");
  if (failing.length) {
    lines.push("These facts' evidence no longer appears in the current source. Each needs re-reading against the source and updating (or removing):", "");
    for (const f of failing) lines.push(`- \`${f.id}\` (${f.source}, ${f.where}) — ${f.claim}`, `  - not found together: ${f.failedEvidence.map((grp) => grp.map((t) => `\`${t}\``).join(" + ")).join("; ")}`);
  } else lines.push("Every checkable fact's evidence is present in the current sources.");
  if (manualDue.length) lines.push("", "These facts can't be checked by text, and their source changed — a person must re-read them:", "", ...manualDue.map((m) => `- \`${m.id}\` (${m.source}) — ${m.check}`));
  if (changed.length) lines.push("", "A changed source can also add things no existing fact covers — new licences, new rules. Read the change log and new headings above, and add facts for anything that matters.");
  lines.push("", `_Checked ${today} by scripts/watch/licensing-watch.js. Evidence checks prove a fact hasn't drifted from its source, not that its wording is right._`, "");
  const report = lines.join("\n");
  console.log(report);
  const rf = opt("--report-file", null);
  if (rf) fs.writeFileSync(rf, report);

  lib.writeJson(path.join(WORK, "change.json"), {
    checked: today,
    workDir: path.relative(lib.ROOT, WORK).replace(/\\/g, "/"),
    sources: Object.fromEntries(Object.entries(sources).map(([id, s]) => [id, {
      type: s.type, name: s.name, changed: s.changed, was: s.was, edition: s.edition, lastModified: s.lastModified,
      headingsAdded: s.headingsAdded, headingsRemoved: s.headingsRemoved, changeLog: s.changeLog, text: s.files,
    }])),
    failing, manual: manualDue,
  });

  // ── modes ───────────────────────────────────────────────────
  if (flag("--verify")) process.exit(failing.length ? 1 : 0);

  if (flag("--accept")) {
    if (failing.length) { console.error(`\nNot accepted: ${failing.length} fact(s) still fail verification.`); process.exit(1); }
    for (const [id, s] of Object.entries(sources)) {
      if (s.changed) for (const f of doc.facts) if (f.source === id) f.verified = today;
      Object.assign(doc.sources[id], { edition: s.edition, lastModified: s.lastModified, sha256: s.sha256 });
      snapshot.sources[id] = { edition: s.edition, toc: s.toc };
    }
    for (const id of Object.keys(snapshot.sources)) if (!sources[id]) delete snapshot.sources[id];
    delete snapshot.guides;
    doc.lastVerified = today;
    lib.writeJson(lib.FACTS_FILE, doc);
    lib.writeJson(lib.SNAPSHOT_FILE, snapshot);
    if (flag("--bump")) bumpLicensingPlugin();
    console.error("\nAccepted: baseline recorded for the current sources.");
    return;
  }

  const actionable = changed.length > 0 || failing.length > 0;
  const what = changed.length ? changed.map(([, s]) => s.name.replace(/^Microsoft /, "")).slice(0, 2).join(", ") + (changed.length > 2 ? ` +${changed.length - 2}` : "") : "facts failing";
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `actionable=${actionable}\nwhat=${what}\n`);
}

// The facts ship inside the licensing plugin; Claude Code only refreshes a plugin whose version changed.
function bumpLicensingPlugin() {
  const rel = "plugins/licensing/.claude-plugin/plugin.json";
  const pj = path.join(lib.ROOT, rel);
  const p = lib.readJson(pj);
  // Once per change: if the version already differs from the last commit, it has been bumped.
  const committed = require("child_process").spawnSync("git", ["show", `HEAD:${rel}`], { cwd: lib.ROOT, encoding: "utf8" });
  if (committed.status === 0 && JSON.parse(committed.stdout).version !== p.version) { console.error(`licensing plugin already bumped to ${p.version}`); return; }
  const [a, b, c] = p.version.split(".").map(Number);
  const next = `${a}.${b}.${c + 1}`;
  const readme = path.join(lib.ROOT, "README.md");
  const r = fs.readFileSync(readme, "utf8");
  if (r.includes(`### licensing (${p.version})`)) fs.writeFileSync(readme, r.replace(`### licensing (${p.version})`, `### licensing (${next})`));
  p.version = next;
  lib.writeJson(pj, p);
  console.error(`licensing plugin ${a}.${b}.${c} → ${next}`);
}

main().catch((e) => { console.error(`licensing-watch failed: ${e.message}`); process.exit(2); });
