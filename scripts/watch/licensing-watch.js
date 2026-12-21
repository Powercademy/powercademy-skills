#!/usr/bin/env node
/**
 * Powercademy Skills — licensing watch
 *
 * Keeps the licensing facts honest against Microsoft's licensing guides
 * (Power Platform, Dynamics 365, Copilot Studio). No model in the loop.
 *
 * For each guide in plugins/design/shared/licensing-facts.json it downloads the
 * PDF, fingerprints it, extracts the text, and checks every fact's evidence.
 *
 *   node scripts/watch/licensing-watch.js                 watch: has a guide changed? which facts fail?
 *   node scripts/watch/licensing-watch.js --verify        check every fact; exit 1 if any fails
 *   node scripts/watch/licensing-watch.js --accept        all facts pass → record the new editions as the baseline
 *
 * Options:
 *   --work-dir <dir>     where PDFs and extracted text go (default .licensing-work, git-ignored)
 *   --from-dir <dir>     use <guide-id>.pdf files already there instead of downloading
 *   --report-file <f>    also write the markdown report
 *   --bump               with --accept: bump the design plugin's patch version (it ships the facts)
 *   --rehearse           age the facts on disk (one guide looks old, two prices are wrong) to
 *                        rehearse the whole update pipeline; never commit the result as-is
 *
 * Watch mode exits 0 and writes `actionable=true|false` to $GITHUB_OUTPUT, plus
 * <work-dir>/change.json for whoever updates the facts (see the repo skill
 * update-licensing-facts). Needs `pdftotext` (poppler-utils).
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
  const g = Object.keys(doc.guides)[0];
  doc.guides[g].sha256 = "rehearsal";
  doc.guides[g].edition = "rehearsal (pretend this is last month's edition)";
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

async function main() {
  let doc = lib.readJson(lib.FACTS_FILE);
  if (flag("--rehearse")) { rehearse(doc); doc = lib.readJson(lib.FACTS_FILE); }
  const snapshot = lib.readJson(lib.SNAPSHOT_FILE, { guides: {} });
  fs.mkdirSync(WORK, { recursive: true });

  // With --from-dir, an earlier run's change.json remembers when each guide was last modified.
  const earlier = FROM ? lib.readJson(path.join(path.resolve(FROM), "change.json"), { guides: {} }) : { guides: {} };
  const guides = {};
  for (const [id, g] of Object.entries(doc.guides)) {
    const pdf = path.join(FROM ? path.resolve(FROM) : WORK, `${id}.pdf`);
    let lastModified = earlier.guides[id]?.lastModified || null;
    if (!FROM) lastModified = (await lib.download(g.url, pdf)).lastModified;
    else if (!fs.existsSync(pdf)) throw new Error(`${pdf} not found`);
    const { layout, raw } = lib.extract(pdf);
    fs.writeFileSync(path.join(WORK, `${id}.layout.txt`), layout);
    fs.writeFileSync(path.join(WORK, `${id}.raw.txt`), raw);
    const sha = lib.sha256(pdf);
    const edition = lib.editionOf(layout) || lib.editionOf(raw);
    const toc = lib.tocOf(layout);
    const before = snapshot.guides[id]?.toc || [];
    guides[id] = {
      name: g.name, url: g.url, sha256: sha, edition, lastModified: lastModified || g.lastModified || null, toc,
      changed: sha !== g.sha256,
      was: { edition: g.edition || null, sha256: g.sha256 || null },
      headingsAdded: before.length ? toc.filter((h) => !before.includes(h)) : [],
      headingsRemoved: before.filter((h) => !toc.includes(h)),
      changeLog: lib.changeLogFor(layout, edition),
      texts: [lib.norm(layout), lib.norm(raw)],
    };
  }

  const failing = [];
  const manual = [];
  for (const f of doc.facts) {
    if (f.manual) { manual.push(f.id); continue; }
    const g = guides[f.guide];
    const r = lib.verifyFact(f, g.texts);
    if (!r.ok) failing.push({ id: f.id, guide: f.guide, claim: f.claim, where: f.where, failedEvidence: r.failed });
  }
  const changed = Object.entries(guides).filter(([, g]) => g.changed);

  // ── report ──────────────────────────────────────────────────
  const lines = [];
  lines.push(changed.length ? `## Licensing guides changed` : `## Licensing guides: no change`, "");
  for (const [id, g] of Object.entries(guides)) {
    lines.push(`- **${g.name}** — ${g.changed ? `**changed**: ${g.was.edition || "no baseline"} → ${g.edition}` : `${g.edition}, unchanged`} ([guide](${g.url}), last modified ${g.lastModified || "unknown"})`);
    if (g.changed) {
      if (g.headingsAdded.length) lines.push(`  - New headings: ${g.headingsAdded.map((h) => `\`${h}\``).join(", ")}`);
      if (g.headingsRemoved.length) lines.push(`  - Removed headings: ${g.headingsRemoved.map((h) => `\`${h}\``).join(", ")}`);
      if (g.changeLog.length) lines.push(`  - Microsoft's change log for ${g.edition} (see the guide's change-log appendix for the full table):`, ...g.changeLog.map((l) => `    - ${l}`));
    }
    void id;
  }
  lines.push("", `### Facts: ${doc.facts.length - failing.length - manual.length} verified, ${failing.length} failing, ${manual.length} need a person`, "");
  if (failing.length) {
    lines.push("These facts' evidence no longer appears in the current guide. Each needs re-reading against the guide and updating (or removing):", "");
    for (const f of failing) lines.push(`- \`${f.id}\` (${f.guide}, ${f.where}) — ${f.claim}`, `  - not found together: ${f.failedEvidence.map((grp) => grp.map((t) => `\`${t}\``).join(" + ")).join("; ")}`);
  } else lines.push("Every fact's evidence is present in the current guides.");
  if (manual.length) lines.push("", `Facts that can't be checked by text and need a person to re-read them each edition: ${manual.map((m) => `\`${m}\``).join(", ")}`);
  if (changed.length) lines.push("", "A changed guide can also add things no existing fact covers — new licences, new rules. Read the change log and new headings above, and add facts for anything that matters.");
  lines.push("", `_Checked ${today} by scripts/watch/licensing-watch.js. Evidence checks prove a fact hasn't drifted from the guide, not that its wording is right._`, "");
  const report = lines.join("\n");
  console.log(report);
  const rf = opt("--report-file", null);
  if (rf) fs.writeFileSync(rf, report);

  lib.writeJson(path.join(WORK, "change.json"), {
    checked: today,
    workDir: path.relative(lib.ROOT, WORK).replace(/\\/g, "/"),
    guides: Object.fromEntries(Object.entries(guides).map(([id, g]) => [id, {
      name: g.name, changed: g.changed, was: g.was, edition: g.edition, lastModified: g.lastModified,
      headingsAdded: g.headingsAdded, headingsRemoved: g.headingsRemoved, changeLog: g.changeLog,
      text: { layout: `${id}.layout.txt`, raw: `${id}.raw.txt` },
    }])),
    failing, manual,
  });

  // ── modes ───────────────────────────────────────────────────
  if (flag("--verify")) process.exit(failing.length ? 1 : 0);

  if (flag("--accept")) {
    if (failing.length) { console.error(`\nNot accepted: ${failing.length} fact(s) still fail verification.`); process.exit(1); }
    for (const [id, g] of Object.entries(guides)) {
      if (g.changed) for (const f of doc.facts) if (f.guide === id) f.verified = today;
      Object.assign(doc.guides[id], { edition: g.edition, lastModified: g.lastModified, sha256: g.sha256 });
      snapshot.guides[id] = { edition: g.edition, toc: g.toc };
    }
    doc.lastVerified = today;
    lib.writeJson(lib.FACTS_FILE, doc);
    lib.writeJson(lib.SNAPSHOT_FILE, snapshot);
    if (flag("--bump")) bumpDesignPlugin();
    console.error("\nAccepted: baseline recorded for the current editions.");
    return;
  }

  const actionable = changed.length > 0 || failing.length > 0;
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `actionable=${actionable}\neditions=${Object.values(guides).map((g) => g.edition).filter((v, i, a) => a.indexOf(v) === i).join(", ")}\n`);
}

// The facts ship inside the design plugin; Claude Code only refreshes a plugin whose version changed.
function bumpDesignPlugin() {
  const rel = "plugins/design/.claude-plugin/plugin.json";
  const pj = path.join(lib.ROOT, rel);
  const p = lib.readJson(pj);
  // Once per change: if the version already differs from the last commit, it has been bumped.
  const committed = require("child_process").spawnSync("git", ["show", `HEAD:${rel}`], { cwd: lib.ROOT, encoding: "utf8" });
  if (committed.status === 0 && JSON.parse(committed.stdout).version !== p.version) { console.error(`design plugin already bumped to ${p.version}`); return; }
  const [a, b, c] = p.version.split(".").map(Number);
  const next = `${a}.${b}.${c + 1}`;
  const readme = path.join(lib.ROOT, "README.md");
  const r = fs.readFileSync(readme, "utf8");
  if (r.includes(`### design (${p.version})`)) fs.writeFileSync(readme, r.replace(`### design (${p.version})`, `### design (${next})`));
  p.version = next;
  lib.writeJson(pj, p);
  console.error(`design plugin ${a}.${b}.${c} → ${next}`);
}

main().catch((e) => { console.error(`licensing-watch failed: ${e.message}`); process.exit(2); });
