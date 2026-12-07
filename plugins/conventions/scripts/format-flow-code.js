#!/usr/bin/env node
/**
 * Powercademy conventions — format the code dumped into a cloud flow.
 *
 * Coding agents often write an action input as one long line: a whole HTML
 * email in the Send email body, a JSON request body as a string. It works,
 * and it's unreadable in the designer. This script takes a flow definition
 * (the JSON the build tool returns) and:
 *
 *   1. pretty-prints HTML and JSON strings in action inputs — every @{...}
 *      expression token is protected and left byte-for-byte as it was;
 *   2. moves a long template (more than --extract-lines lines once formatted)
 *      into its own Compose action, placed just before the action that used
 *      it, and points the field at the Compose output;
 *   3. lists long single-line expressions for the agent to split by hand;
 *   4. PROVES each change is equivalent before writing anything: HTML must be
 *      identical once whitespace at block-tag boundaries is removed, JSON once
 *      whitespace outside strings is removed. A string that fails the proof is
 *      left untouched and reported.
 *
 * HTML: line breaks and indentation go only around block-level tags (div, p,
 * table, tr, td, ul, li, h1–h6, …). Whitespace between inline tags (span, b,
 * a, strong) can show as a space in the email, so inline runs stay on one
 * line, and <pre>, <textarea>, <script> and <style> are never touched.
 *
 * Usage:
 *   node <plugin>/scripts/format-flow-code.js <flow.json> [--out <file>]
 *        [--extract-lines 15] [--no-extract] [--json]
 *
 * <flow.json> may be the bare definition ({ "triggers", "actions", … }) or a
 * wrapper holding it at .definition or .properties.definition; the output keeps
 * the same shape. Without --out, nothing is written: it only reports.
 * Exit 1 if any string failed its equivalence proof.
 */

const fs = require("fs");

// ── args ──────────────────────────────────────────────────────
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i === -1 ? d : args[i + 1]; };
const flag = (n) => args.includes(n);
const VALUED = new Set(["--out", "--extract-lines"]);
const IN = args.find((a, i) => !a.startsWith("--") && !VALUED.has(args[i - 1]));
const OUT = opt("--out", null);
const EXTRACT_LINES = flag("--no-extract") ? Infinity : parseInt(opt("--extract-lines", "15"), 10);
const LONG_EXPR = 200;

// ── expression tokens: @{...} protected as opaque placeholders ─
// A token runs from "@{" to its matching "}", skipping braces inside
// single-quoted string literals ('' is an escaped quote). "@@" is a literal @.
function maskTokens(s) {
  const tokens = [];
  let out = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "@" && s[i + 1] === "@") { out += "@@"; i++; continue; }
    if (s[i] === "@" && s[i + 1] === "{") {
      let depth = 0, j = i + 1, inStr = false;
      for (; j < s.length; j++) {
        const c = s[j];
        if (inStr) { if (c === "'") { if (s[j + 1] === "'") j++; else inStr = false; } continue; }
        if (c === "'") inStr = true;
        else if (c === "{") depth++;
        else if (c === "}") { depth--; if (depth === 0) break; }
      }
      if (j >= s.length) return null; // unbalanced: leave the string alone
      tokens.push(s.slice(i, j + 1));
      out += `\u0000${tokens.length - 1}\u0000`;
      i = j;
      continue;
    }
    out += s[i];
  }
  return { masked: out, tokens };
}
const unmask = (s, tokens) => s.replace(/\u0000(\d+)\u0000/g, (_, n) => tokens[+n]);

// ── HTML ──────────────────────────────────────────────────────
const BLOCK = new Set("address article aside blockquote body br caption center col colgroup dd details div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 head header hr html li main nav ol p section summary table tbody td tfoot th thead title tr ul".split(" "));
const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAW = new Set(["pre", "textarea", "script", "style"]);
const looksHtml = (m) => /<\/?(div|p|table|tr|td|th|span|br|b|strong|a|ul|ol|li|h[1-6]|img|thead|tbody|html|body)\b[^>]*>/i.test(m);

// Split into tags and text; keep raw elements whole.
function htmlParts(s) {
  const parts = [];
  const re = /<!--[\s\S]*?-->|<\/?([a-zA-Z][a-zA-Z0-9]*)\b[^>]*>/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) parts.push({ text: s.slice(last, m.index) });
    const name = (m[1] || "").toLowerCase();
    const closing = m[0].startsWith("</");
    if (!closing && RAW.has(name)) {
      const end = s.toLowerCase().indexOf(`</${name}`, re.lastIndex);
      const close = end === -1 ? -1 : s.indexOf(">", end);
      if (close === -1) return null;
      parts.push({ raw: s.slice(m.index, close + 1), name, block: true });
      re.lastIndex = last = close + 1;
      continue;
    }
    parts.push({ tag: m[0], name, closing, comment: !m[1], selfClosing: VOID.has(name) || /\/>$/.test(m[0]) });
    last = re.lastIndex;
  }
  if (last < s.length) parts.push({ text: s.slice(last) });
  return parts;
}

function formatHtml(s) {
  const parts = htmlParts(s);
  if (!parts) return null;
  const isBlock = (p) => p.raw || p.comment || (p.tag && BLOCK.has(p.name));
  const lines = [];
  let line = "", depth = 0;
  const flush = () => { if (line.trim()) lines.push("  ".repeat(Math.max(depth, 0)) + line.trim()); line = ""; };
  for (const p of parts) {
    if (p.text !== undefined) {
      // Whitespace-only text next to a block boundary carries no meaning.
      if (!p.text.trim()) { if (line) line += p.text; continue; }
      line += p.text;
      continue;
    }
    if (!isBlock(p)) { line += p.tag; continue; }
    if (p.raw || p.comment) { flush(); lines.push("  ".repeat(depth) + (p.raw || p.tag)); continue; }
    if (p.closing) { flush(); depth--; lines.push("  ".repeat(Math.max(depth, 0)) + p.tag); continue; }
    flush();
    lines.push("  ".repeat(depth) + p.tag);
    if (!p.selfClosing) depth++;
  }
  flush();
  // Fold a block whose only content is one short line back onto one line:
  // <td>Total</td> reads better than three lines.
  const folded = [];
  for (let i = 0; i < lines.length; i++) {
    const a = lines[i], b = lines[i + 1], c = lines[i + 2];
    const open = a && a.trim().match(/^<([a-z0-9]+)\b[^>]*>$/i);
    if (open && b && c && c.trim() === `</${open[1]}>` && !/^</.test(b.trim()) && b.trim().length <= 60) {
      folded.push(a + b.trim() + c.trim()); i += 2; continue;
    }
    folded.push(a);
  }
  return folded.join("\n");
}

// Equivalence: identical once whitespace touching a block-level tag is removed.
function canonHtml(s) {
  const parts = htmlParts(s);
  if (!parts) return null;
  let out = "";
  const blockAt = (i) => { const p = parts[i]; return p && (p.raw || p.comment || (p.tag && BLOCK.has(p.name))); };
  parts.forEach((p, i) => {
    if (p.text === undefined) { out += p.raw || p.tag; return; }
    let t = p.text;
    if (blockAt(i - 1) || i === 0) t = t.replace(/^\s+/, "");
    if (blockAt(i + 1) || i === parts.length - 1) t = t.replace(/\s+$/, "");
    out += t;
  });
  return out;
}

// ── JSON (tolerant: tokens may sit inside or outside strings) ──
function looksJson(m) {
  const t = m.trim();
  return (t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]") && t.includes("{"));
}
function formatJson(s) {
  let out = "", depth = 0, inStr = false;
  const nl = () => "\n" + "  ".repeat(depth);
  const t = s.trim();
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (inStr) { out += c; if (c === "\\") { out += t[++i]; } else if (c === '"') inStr = false; continue; }
    if (/\s/.test(c)) continue;
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === "{" || c === "[") {
      const close = c === "{" ? "}" : "]";
      let k = i + 1; while (/\s/.test(t[k])) k++;
      if (t[k] === close) { out += c + close; i = k; continue; }
      depth++; out += c + nl(); continue;
    }
    if (c === "}" || c === "]") { depth--; out += nl() + c; continue; }
    if (c === ",") { out += "," + nl(); continue; }
    if (c === ":") { out += ": "; continue; }
    out += c;
  }
  return inStr || depth !== 0 ? null : out;
}
function canonJson(s) {
  let out = "", inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { out += c; if (c === "\\") out += s[++i]; else if (c === '"') inStr = false; continue; }
    if (/\s/.test(c)) continue;
    if (c === '"') inStr = true;
    out += c;
  }
  return out;
}

// ── format one string, with proof ─────────────────────────────
function formatString(value) {
  if (typeof value !== "string" || value.length < 80) return null;
  if (/^@[^{@]/.test(value)) return value.length > LONG_EXPR ? { kind: "expression", long: true } : null;
  const mk = maskTokens(value);
  if (!mk) return null;
  let kind, formatted, proof;
  if (looksHtml(mk.masked)) {
    kind = "HTML";
    formatted = formatHtml(mk.masked);
    proof = formatted !== null && canonHtml(formatted) === canonHtml(mk.masked);
  } else if (looksJson(mk.masked)) {
    kind = "JSON";
    formatted = formatJson(mk.masked);
    proof = formatted !== null && canonJson(formatted) === canonJson(mk.masked);
  } else return null;
  if (formatted === null || !proof) return { kind, failed: true };
  const result = unmask(formatted, mk.tokens);
  if (mk.tokens.some((t) => !result.includes(t))) return { kind, failed: true };
  return { kind, value: result, changed: result !== value, lines: result.split("\n").length };
}

// ── walk the definition ───────────────────────────────────────
function containers(actions, path, out = []) {
  for (const [name, a] of Object.entries(actions || {})) {
    out.push({ map: actions, name, action: a, path: [...path, name] });
    if (a.actions) containers(a.actions, [...path, name], out);
    if (a.else?.actions) containers(a.else.actions, [...path, name, "else"], out);
    for (const [k, c] of Object.entries(a.cases || {})) containers(c.actions, [...path, name, k], out);
    if (a.default?.actions) containers(a.default.actions, [...path, name, "default"], out);
  }
  return out;
}

function walkInputs(node, path, visit) {
  if (typeof node === "string") return visit(node, path);
  if (Array.isArray(node)) { node.forEach((v, i) => { const r = walkInputs(v, [...path, i], visit); if (r !== undefined) node[i] = r; }); return; }
  if (node && typeof node === "object") for (const k of Object.keys(node)) { const r = walkInputs(node[k], [...path, k], visit); if (r !== undefined) node[k] = r; }
}

const safeName = (s) => s.replace(/[^A-Za-z0-9_()-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "").slice(0, 80);

function run(definition, extractLines = EXTRACT_LINES) {
  const report = [];
  const all = containers(definition.actions, []);
  const used = new Set(all.map((x) => x.name));
  for (const { map, name, action, path } of all) {
    if (!action.inputs) continue;
    const isCompose = action.type === "Compose";
    const pending = [];
    walkInputs(action.inputs, [], (value, fieldPath) => {
      const r = formatString(value);
      if (!r) return undefined;
      const field = fieldPath.join("/") || "inputs";
      if (r.long) { report.push({ action: path.join(" › "), field, kind: r.kind, result: `long expression (${value.length} chars) — split into named Compose steps by hand` }); return undefined; }
      if (r.failed) { report.push({ action: path.join(" › "), field, kind: r.kind, result: "left as it was — couldn't prove a formatted version equivalent", failed: true }); return undefined; }
      if (!isCompose && r.lines > extractLines) {
        pending.push({ field, value: r.value, kind: r.kind, lines: r.lines, fieldPath });
        return undefined;
      }
      if (r.changed) report.push({ action: path.join(" › "), field, kind: r.kind, result: `formatted in place (${r.lines} lines)` });
      return r.changed ? r.value : undefined;
    });
    // Move long templates into a Compose placed just before this action.
    for (const p of pending) {
      const last = String(p.fieldPath[p.fieldPath.length - 1]).split("/").pop();
      const base = safeName(`Compose_${last}_for_${name}`);
      let composeName = base;
      for (let n = 2; used.has(composeName); n++) composeName = base.slice(0, 76) + `_${n}`;
      used.add(composeName);
      map[composeName] = { type: "Compose", inputs: p.value, runAfter: action.runAfter || {} };
      action.runAfter = { [composeName]: ["Succeeded"] };
      let target = action.inputs;
      for (const k of p.fieldPath.slice(0, -1)) target = target[k];
      target[p.fieldPath[p.fieldPath.length - 1]] = `@{outputs('${composeName.replace(/'/g, "''")}')}`;
      report.push({ action: path.join(" › "), field: p.field, kind: p.kind, result: `moved into Compose "${composeName}" (${p.lines} lines), formatted` });
    }
  }
  return report;
}

// ── main ──────────────────────────────────────────────────────
function main() {
  if (!IN) { console.error("usage: format-flow-code.js <flow.json> [--out <file>] [--extract-lines 15] [--no-extract] [--json]"); process.exit(2); }
  const doc = JSON.parse(fs.readFileSync(IN, "utf8"));
  const def = doc.actions ? doc : doc.definition?.actions ? doc.definition : doc.properties?.definition;
  if (!def?.actions) { console.error("No flow definition found (expected .actions, .definition or .properties.definition)."); process.exit(2); }
  const report = run(def);
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(doc, null, 2) + "\n");
  if (flag("--json")) console.log(JSON.stringify({ written: OUT, report }, null, 2));
  else {
    if (!report.length) console.log("Nothing to format: no long HTML or JSON strings, no long expressions.");
    for (const r of report) console.log(`${r.failed ? "✗" : "✓"} ${r.action} · ${r.field} · ${r.kind}: ${r.result}`);
    if (OUT) console.log(`Written: ${OUT}`);
    else if (report.some((r) => !r.failed && !r.result.startsWith("long"))) console.log("Report only — pass --out <file> to write the formatted definition.");
  }
  process.exit(report.some((r) => r.failed) ? 1 : 0);
}

module.exports = { maskTokens, formatHtml, canonHtml, formatJson, canonJson, formatString, run };
if (require.main === module) main();
