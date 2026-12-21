/**
 * Powercademy Skills — licensing watch, shared functions.
 *
 * The licensing facts (plugins/licensing/shared/licensing-facts.json) are only as
 * good as their grounding in Microsoft's sources: the licensing guides (PDFs)
 * and the Microsoft Learn licensing pages. Everything here is deterministic —
 * no model: fetch a source, fingerprint it, get its text, and check that each
 * fact's evidence still appears in it.
 *
 * Evidence is names and numbers, never Microsoft's prose: each fact lists
 * groups of short tokens ("Power Apps Premium", "$20 per user/month") that must
 * appear close together in the guide. If a price or a rule changes, the tokens
 * stop co-occurring and the fact fails. That proves a fact hasn't drifted; it
 * does not prove the claim's wording is right — a person reviews that.
 *
 * Text extraction needs `pdftotext` (poppler-utils). Nothing extracted from a
 * guide is ever committed.
 */

const { spawnSync } = require("child_process");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const FACTS_FILE = path.join(ROOT, "plugins", "licensing", "shared", "licensing-facts.json");
const SNAPSHOT_FILE = path.join(ROOT, "watch", "licensing-snapshot.json");
const DEFAULT_WINDOW = 800;
const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";

const readJson = (f, fallback) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch (e) { if (fallback !== undefined) return fallback; throw e; } };
const writeJson = (f, data) => fs.writeFileSync(f, JSON.stringify(data, null, 2) + "\n");

// Same text, whatever the extractor did with quotes, dashes and line breaks.
const norm = (s) => String(s)
  .replace(/[\u2018\u2019\u00b4`]/g, "'")
  .replace(/[\u201c\u201d]/g, '"')
  .replace(/[\u2013\u2014]/g, "-")
  .replace(/\s+/g, " ")
  .toLowerCase();

// Do all tokens appear within `window` characters of some occurrence of the first?
function holds(textNorm, tokens, window = DEFAULT_WINDOW) {
  const t = tokens.map(norm);
  for (let from = 0; ; ) {
    const i = textNorm.indexOf(t[0], from);
    if (i < 0) return false;
    const slice = textNorm.slice(Math.max(0, i - window), i + t[0].length + window);
    if (t.every((x) => slice.includes(x))) return true;
    from = i + 1;
  }
}

// A fact passes when every evidence group holds in at least one extraction of its guide.
function verifyFact(fact, texts) {
  const failed = (fact.evidence || []).filter((group) => !texts.some((t) => holds(t, group, fact.window)));
  return { ok: failed.length === 0 && (fact.evidence || []).length > 0, failed };
}

// "December 2026" from the cover or the running footer.
function editionOf(text) {
  const m = text.slice(0, 4000).match(new RegExp(`\\b(${MONTHS}) (20\\d\\d)\\b`));
  return m ? `${m[1]} ${m[2]}` : null;
}

// Headings from the table of contents: "Power Apps ........ 6".
function tocOf(text) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(.+?)\s*\.{5,}\s*(?:\d+|Error!.*)\s*$/);
    if (m) out.push(m[1].replace(/\s+/g, " ").trim());
  }
  return [...new Set(out)];
}

// Rows of Microsoft's own change-log appendix that mention this edition.
// Short, factual, and capped — a pointer into the guide, not a copy of it.
function changeLogFor(text, edition) {
  const i = text.lastIndexOf("Change Log");
  if (i < 0 || !edition) return [];
  return text.slice(i).split(/\r?\n/)
    .filter((l) => l.includes(edition) && !/Licensing Guide \|/.test(l))
    .map((l) => l.replace(/\s+/g, " ").trim().slice(0, 180))
    .filter(Boolean)
    .slice(0, 12);
}

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

async function head(url) {
  const r = await fetch(url, { method: "HEAD", redirect: "follow" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return { finalUrl: r.url, lastModified: r.headers.get("last-modified"), length: Number(r.headers.get("content-length")) || null };
}

async function download(url, file) {
  const r = await fetch(url, { redirect: "follow" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  if (!/pdf/i.test(r.headers.get("content-type") || "")) throw new Error(`${url}: not a PDF (${r.headers.get("content-type")})`);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  return { finalUrl: r.url, lastModified: r.headers.get("last-modified") };
}

// A Microsoft Learn page, as the markdown Learn serves for it: its last-updated
// date, its body (front matter removed, so only content changes change the
// fingerprint) and its headings.
function learnParts(markdown) {
  const fm = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  const body = fm ? markdown.slice(fm[0].length) : markdown;
  const updated = fm && fm[1].match(/^updated_at:\s*(\S+)/m);
  const headings = body.split(/\r?\n/).filter((l) => /^#{1,4} /.test(l)).map((l) => l.replace(/^#+\s*/, "").trim());
  return {
    updatedAt: updated ? updated[1].slice(0, 10) : null,
    body,
    headings: [...new Set(headings)],
    sha256: crypto.createHash("sha256").update(body.replace(/\r\n/g, "\n")).digest("hex"),
  };
}

async function fetchLearn(url) {
  const r = await fetch(url, { headers: { Accept: "text/markdown" }, redirect: "follow" });
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  if (!/markdown/i.test(r.headers.get("content-type") || "")) throw new Error(`${url}: Learn did not return markdown (${r.headers.get("content-type")})`);
  return r.text();
}

// Two extractions: layout-preserving (keeps table rows together) and reading order.
function extract(pdf) {
  const run = (args) => {
    const r = spawnSync("pdftotext", ["-enc", "UTF-8", ...args, pdf, "-"], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (r.error) throw new Error(`pdftotext not found — install poppler-utils (${r.error.code})`);
    if (r.status !== 0) throw new Error(`pdftotext failed: ${r.stderr}`);
    return r.stdout;
  };
  return { layout: run(["-layout"]), raw: run([]) };
}

module.exports = {
  ROOT, FACTS_FILE, SNAPSHOT_FILE, DEFAULT_WINDOW,
  readJson, writeJson, norm, holds, verifyFact, editionOf, tocOf, changeLogFor, sha256, head, download, extract, learnParts, fetchLearn,
};
