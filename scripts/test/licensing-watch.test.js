#!/usr/bin/env node
/**
 * Tests for scripts/watch/licensing-lib.js — synthetic text only (no PDFs, no
 * network, none of Microsoft's guide text). Run: node scripts/test/licensing-watch.test.js
 */
const assert = require("assert");
const path = require("path");
const lib = require(path.join(__dirname, "..", "watch", "licensing-lib.js"));

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`✓ ${name}`); };

const GUIDE = `
Example Licensing Guide
March 2031

Table of Contents
How to buy ........................................................ 4
Widget Apps ....................................................... 6
     Widget Automate ............................................. 9
Development and Testing ............................. Error! Bookmark not defined.
Appendix D: Change Log ............................................ 31

Example Licensing Guide | March 2031 P a g e | 7
Widget Apps                    Widget Apps Premium        Widget Apps per app
Licensing Overview             RECOMMENDED

                               $20 per user/month*        $10 per active
                               (or $12 per user/month     user/app/month
                               with 2,000+ new licenses)

Widget Automate use rights included with Widget Apps don\u2019t include RPA.
Every top-level flow needs to be
licensed individually.
${"filler line that pushes things far apart\n".repeat(60)}
Widget Hosted Process    $215 per bot/month

Appendix D: Change Log
Page(s)  Topic        Change  Action                         Date
8        Widget Apps  New     Fabric backend support         March 2031
6        Widget Apps  Update  Agentic authoring              February 2031
Example Licensing Guide | March 2031 P a g e | 31
`;
const T = [lib.norm(GUIDE)];

test("holds: tokens near each other, across line breaks and curly quotes", () => {
  assert.ok(lib.holds(T[0], ["Widget Apps Premium", "$20 per user/month"]));
  assert.ok(lib.holds(T[0], ["$12 per user/month", "2,000+"]));
  assert.ok(lib.holds(T[0], ["use rights included with Widget Apps don't include RPA"]));
  assert.ok(lib.holds(T[0], ["Every top-level flow needs to be licensed individually"]));
});

test("holds: a changed price fails", () => {
  assert.ok(!lib.holds(T[0], ["Widget Apps Premium", "$18 per user/month"]));
  assert.ok(!lib.holds(T[0], ["Widget Apps Premium", "$25 per user/month"]));
});

test("holds: tokens that exist but far apart do not count", () => {
  assert.ok(lib.holds(T[0], ["Widget Hosted Process", "$215 per bot/month"]));
  assert.ok(!lib.holds(T[0], ["Widget Apps Premium", "$215 per bot/month"]), "price belongs to a different product, far away");
  assert.ok(lib.holds(T[0], ["Widget Apps Premium", "$215 per bot/month"], 100000), "only a huge window joins them");
});

test("verifyFact: every group must hold; no evidence never passes", () => {
  const ok = lib.verifyFact({ evidence: [["Widget Apps Premium", "$20 per user/month"], ["$12 per user/month", "2,000+"]] }, T);
  assert.deepStrictEqual(ok, { ok: true, failed: [] });
  const bad = lib.verifyFact({ evidence: [["Widget Apps Premium", "$20 per user/month"], ["$11 per user/month", "2,000+"]] }, T);
  assert.strictEqual(bad.ok, false);
  assert.deepStrictEqual(bad.failed, [["$11 per user/month", "2,000+"]]);
  assert.strictEqual(lib.verifyFact({ evidence: [] }, T).ok, false);
  assert.strictEqual(lib.verifyFact({}, T).ok, false);
});

test("verifyFact: passes if either extraction has it", () => {
  const scrambled = lib.norm("Widget Apps Premium\n" + "x\n".repeat(2000) + "$20 per user/month");
  assert.strictEqual(lib.verifyFact({ evidence: [["Widget Apps Premium", "$20 per user/month"]] }, [scrambled]).ok, false);
  assert.strictEqual(lib.verifyFact({ evidence: [["Widget Apps Premium", "$20 per user/month"]] }, [scrambled, T[0]]).ok, true);
});

test("editionOf reads the cover", () => {
  assert.strictEqual(lib.editionOf(GUIDE), "March 2031");
  assert.strictEqual(lib.editionOf("no date here"), null);
});

test("tocOf lists headings, including broken page references", () => {
  assert.deepStrictEqual(lib.tocOf(GUIDE), ["How to buy", "Widget Apps", "Widget Automate", "Development and Testing", "Appendix D: Change Log"]);
});

test("changeLogFor returns only this edition's rows, capped and trimmed", () => {
  const rows = lib.changeLogFor(GUIDE, "March 2031");
  assert.deepStrictEqual(rows, ["8 Widget Apps New Fabric backend support March 2031"]);
  assert.deepStrictEqual(lib.changeLogFor(GUIDE, null), []);
  const many = GUIDE + Array.from({ length: 30 }, (_, i) => `row ${i} ${"x".repeat(300)} March 2031`).join("\n");
  const capped = lib.changeLogFor(many.replace("Appendix D: Change Log\nPage", "Appendix D: Change Log\nPage"), "March 2031");
  assert.ok(capped.length <= 12 && capped.every((r) => r.length <= 180));
});

test("learnParts: date, headings, and a fingerprint that ignores the front matter", () => {
  const page = (updated, body) => `---\ntitle: Widget meters\nupdated_at: ${updated}\n---\n\n# Widget meters\n\n${body}\n\n## How do meters work?\n\nText.\n\n### Widget per-app meter\n`;
  const a = lib.learnParts(page("2031-03-04T01:03:00.0000000Z", "Repeat access is one charge."));
  assert.strictEqual(a.updatedAt, "2031-03-04");
  assert.deepStrictEqual(a.headings, ["Widget meters", "How do meters work?", "Widget per-app meter"]);
  assert.ok(!a.body.includes("updated_at"));
  const sameBodyNewDate = lib.learnParts(page("2031-04-01T00:00:00Z", "Repeat access is one charge."));
  assert.strictEqual(sameBodyNewDate.sha256, a.sha256, "metadata alone doesn't count as a change");
  const changed = lib.learnParts(page("2031-04-01T00:00:00Z", "Repeat access is two charges."));
  assert.notStrictEqual(changed.sha256, a.sha256);
  const crlf = lib.learnParts(page("2031-03-04T01:03:00Z", "Repeat access is one charge.").replace(/\n/g, "\r\n"));
  assert.strictEqual(crlf.sha256, a.sha256, "line endings don't count as a change");
  assert.strictEqual(lib.learnParts("# No front matter\n\ntext").updatedAt, null);
  assert.ok(lib.holds(lib.norm(a.body), ["Repeat access", "one charge"]));
});

test("the shipped facts file is well formed and every price is in its evidence", () => {
  const { spawnSync } = require("child_process");
  const r = spawnSync(process.execPath, [path.join(__dirname, "..", "lint", "lint-licensing-facts.js")], { encoding: "utf8" });
  assert.strictEqual(r.status, 0, r.stderr);
});

console.log(`\n${passed} passed`);
