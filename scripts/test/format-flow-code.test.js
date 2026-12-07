#!/usr/bin/env node
/**
 * Tests for plugins/conventions/scripts/format-flow-code.js — no network, no
 * tenant. Run: node scripts/test/format-flow-code.test.js (CI runs it in lint).
 */
const assert = require("assert");
const path = require("path");
const f = require(path.join(__dirname, "..", "..", "plugins", "conventions", "scripts", "format-flow-code.js"));

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`✓ ${name}`); };
const clone = (o) => JSON.parse(JSON.stringify(o));

// The shape coding agents produce: a whole HTML email on one line in the
// Send email (V2) body, with expression tokens in text and in the table.
const TH = "padding:6px 12px;border:1px solid #bfbfbf;background:#f2f2f2;font-weight:600;text-align:left";
const EMAIL =
  `<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1a1a1a"><p style="font-size:18px;font-weight:600;margin:0 0 4px 0">Printing Alert Editions</p>` +
  `<p style="margin:0 0 16px 0;color:#555">Print runs with data out on @{formatDateTime(utcNow(), 'dd MMM yyyy')}: @{length(body('Filter_runs'))}</p>` +
  `<table border="1" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:1px solid #bfbfbf;font-size:14px"><thead><tr>` +
  ["project", "edn", "no.", "eta Europe", "eta USA"].map((h) => `<th style="${TH}">${h}</th>`).join("") +
  `</tr></thead><tbody>@{variables('Rows')}</tbody></table></div>`;

const FLOW = {
  triggers: { Recurrence: { type: "Recurrence", recurrence: { frequency: "Day", interval: 1 } } },
  actions: {
    Filter_runs: { type: "Query", inputs: { from: "@body('List_rows')?['value']", where: "@equals(1,1)" }, runAfter: {} },
    "Send_an_email_(V2)": {
      type: "OpenApiConnection",
      inputs: { host: { apiId: "/providers/Microsoft.PowerApps/apis/shared_office365", operationId: "SendEmailV2" }, parameters: { "emailMessage/To": "@{variables('recipients')}", "emailMessage/Subject": "Printing Alert Editions @{formatDateTime(utcNow(),'dd MMM')}", "emailMessage/Body": EMAIL } },
      runAfter: { Filter_runs: ["Succeeded"] },
    },
    Scope_notify: {
      type: "Scope", runAfter: { "Send_an_email_(V2)": ["Succeeded", "Failed"] },
      actions: {
        HTTP_post: { type: "Http", runAfter: {}, inputs: { method: "POST", uri: "https://example.invalid/hook", body: `{"title":"Run @{workflow()?['run']?['name']}","count":@{length(body('Filter_runs'))},"tags":["print","alert"],"meta":{"note":"a, b: {c}","empty":{}}}` } },
      },
    },
  },
};

test("HTML email: formatted, equivalent, every token byte-for-byte", () => {
  const r = f.formatString(EMAIL);
  assert.ok(r && !r.failed && r.kind === "HTML");
  assert.ok(r.lines > 10, "should be multi-line");
  for (const t of ["@{formatDateTime(utcNow(), 'dd MMM yyyy')}", "@{length(body('Filter_runs'))}", "@{variables('Rows')}"]) assert.ok(r.value.includes(t), t);
  const m1 = f.maskTokens(EMAIL), m2 = f.maskTokens(r.value);
  assert.strictEqual(f.canonHtml(m2.masked), f.canonHtml(m1.masked));
  assert.ok(r.value.includes(`<th style="${TH}">project</th>`), "short cells fold onto one line");
});

test("inline whitespace is kept: no space added or removed between inline tags", () => {
  const html = `<div><p>Total: <b>12</b> <i>runs</i>, see <a href="https://example.invalid">report</a>.</p><p>Second paragraph that makes this long enough to format.</p></div>`;
  const r = f.formatString(html);
  assert.ok(r && !r.failed);
  assert.ok(r.value.includes(`Total: <b>12</b> <i>runs</i>, see <a href="https://example.invalid">report</a>.`));
});

test("<pre> and <style> are never touched", () => {
  const pre = "<pre>  line one\n    line two  </pre>";
  const html = `<div><style>p{color:red}  td{padding:0}</style><p>Intro paragraph long enough to be worth formatting at all.</p>${pre}</div>`;
  const r = f.formatString(html);
  assert.ok(r && !r.failed);
  assert.ok(r.value.includes(pre));
  assert.ok(r.value.includes("<style>p{color:red}  td{padding:0}</style>"));
});

test("tokens holding braces and angle brackets inside string literals survive", () => {
  const tok = "@{if(equals(variables('x'),'a}b<c>'),'<b>yes</b>','no {it''s}')}";
  const html = `<div><p>Status: ${tok}</p><p>Another paragraph to make the string long enough.</p></div>`;
  const r = f.formatString(html);
  assert.ok(r && !r.failed);
  assert.ok(r.value.includes(tok));
});

test("JSON body string with tokens inside and outside strings", () => {
  const body = FLOW.actions.Scope_notify.actions.HTTP_post.inputs.body;
  const r = f.formatString(body);
  assert.ok(r && !r.failed && r.kind === "JSON");
  assert.ok(r.value.includes(`"count": @{length(body('Filter_runs'))}`));
  assert.ok(r.value.includes(`"note": "a, b: {c}"`), "punctuation inside strings untouched");
  assert.ok(r.value.includes(`"empty": {}`));
  assert.strictEqual(f.canonJson(f.maskTokens(r.value).masked), f.canonJson(f.maskTokens(body).masked));
});

test("whole-string expressions are reported, never reformatted", () => {
  const long = "@" + "concat(" + "'x',".repeat(60) + "'y')";
  const r = f.formatString(long);
  assert.deepStrictEqual(r, { kind: "expression", long: true });
});

test("definition: long template moves into a Compose wired into runAfter", () => {
  const def = clone(FLOW);
  const report = f.run(def, 15);
  const email = def.actions["Send_an_email_(V2)"];
  const composeName = "Compose_Body_for_Send_an_email_(V2)";
  assert.ok(def.actions[composeName], "compose created in the same container");
  assert.strictEqual(def.actions[composeName].type, "Compose");
  assert.deepStrictEqual(def.actions[composeName].runAfter, { Filter_runs: ["Succeeded"] }, "compose takes the action's old runAfter");
  assert.deepStrictEqual(email.runAfter, { [composeName]: ["Succeeded"] });
  assert.strictEqual(email.inputs.parameters["emailMessage/Body"], `@{outputs('${composeName}')}`);
  assert.strictEqual(email.inputs.parameters["emailMessage/Subject"], FLOW.actions["Send_an_email_(V2)"].inputs.parameters["emailMessage/Subject"], "short strings untouched");
  assert.deepStrictEqual(def.actions.Scope_notify.runAfter, FLOW.actions.Scope_notify.runAfter, "downstream runAfter untouched");
  assert.ok(report.some((r) => r.result.startsWith("moved into Compose")));
  assert.ok(report.every((r) => !r.failed));
});

test("definition: nested scope formatted in place when short enough", () => {
  const def = clone(FLOW);
  f.run(def, 50);
  const http = def.actions.Scope_notify.actions.HTTP_post;
  assert.ok(http.inputs.body.includes("\n"), "formatted");
  assert.ok(!def.actions.Scope_notify.actions[`Compose_body_for_HTTP_post`], "no compose under the threshold");
});

test("idempotent: a second run changes nothing", () => {
  const once = clone(FLOW); f.run(once, 15);
  const twice = clone(once); const report = f.run(twice, 15);
  assert.deepStrictEqual(twice, once);
  assert.ok(report.every((r) => !r.result.startsWith("moved")), "no second compose");
});

test("compose names never collide", () => {
  const def = clone(FLOW);
  def.actions["Compose_Body_for_Send_an_email_(V2)"] = { type: "Compose", inputs: "taken", runAfter: {} };
  f.run(def, 15);
  assert.ok(def.actions["Compose_Body_for_Send_an_email_(V2)_2"]);
  assert.strictEqual(def.actions["Compose_Body_for_Send_an_email_(V2)"].inputs, "taken");
});

console.log(`\n${passed} passed`);
