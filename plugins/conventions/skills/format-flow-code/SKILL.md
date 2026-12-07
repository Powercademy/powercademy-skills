---
name: format-flow-code
description: >
  Format the code an agent dumped into a Power Automate cloud flow - a whole HTML email on one line in the Send email body, a JSON request body as a single string - so a maker can read and maintain it in the designer. Pretty-prints HTML and JSON with every @{...} expression token protected, moves long templates into a named Compose action, flags long expressions to split, and proves the result is equivalent before anything is saved. Run it after any tool builds or edits a flow with an HTML email or JSON body, before verify-flow-in-designer. Trigger on "the email body is a wall of HTML", "format the HTML in my flow", "tidy up the code in this flow", "the Send email body is unreadable", "clean up the JSON body", "make the flow readable in the designer", "the agent dumped code into the action", "minified HTML in the flow", "format the email template". If a flow holds long single-line HTML or JSON in an action input, trigger. When in doubt, trigger.
---

# Format the code in a flow

Coding agents write an action input the way a machine reads it: a whole HTML
email on one line in the Send email body, a JSON request body as one long
string. The flow runs. Then a maker opens the action and faces a wall of text
with expression tokens buried in it, and nobody dares change the email.

This skill makes that code readable without changing what the flow does. The
work is done by a script, not by hand — hand-reformatting HTML full of
`@{...}` tokens is exactly how a token gets broken:

```
node ${PLUGIN_ROOT}/scripts/format-flow-code.js <flow.json> [--out <file>] [--extract-lines 15]
```

What it does, and why it's safe:

- **HTML** gets line breaks and indentation around block-level tags only
  (div, p, table, tr, td, li…). Whitespace between inline tags (span, b, a)
  can show as a space in the email, so inline runs stay on one line;
  `<pre>`, `<style>`, `<script>` and `<textarea>` are never touched. Short
  cells stay on one line: `<td …>Total</td>`.
- **JSON** strings are indented, with tokens inside or outside the quotes.
- **Every `@{...}` token is protected** and comes back byte for byte.
- **Long templates move into a Compose action** placed just before the
  action that used it, taking over its run-after; the field then points at
  the Compose output. The email action shows one token; the template sits in
  its own action, where it can be read and edited as text.
- **Long whole-field expressions are reported, not reformatted.**
- **Each change is proven equivalent before it's written** — HTML identical
  once whitespace at block boundaries is ignored, JSON once whitespace
  outside strings is ignored. A string that can't be proven is left alone and
  reported.

Fetching and updating the definition uses the tool that built the flow — see
*Designer validation* in `${PLUGIN_ROOT}/shared/microsoft-refs.md`.

---

## The steps

1. **Know the blast radius.** A flow is production until proven otherwise
   (`flow-conventions`). Formatting is proven not to change behaviour, but it
   is still a change: in production, show the report and get a yes first.
2. **Fetch the definition** with the build tool and save it in the working
   directory.
3. **Report first.** Run the script without `--out` and show the user what
   it would change: which actions, which fields, what moves into a Compose.
4. **Write it.** Run with `--out`. Rename a generated Compose if a clearer
   name exists (`Compose_order_email_HTML` beats
   `Compose_Body_for_Send_an_email_(V2)`); it has exactly one reference, the
   field it came from — update both.
5. **Split long expressions** the report lists, by hand: each meaningful
   step becomes a named Compose, and the field references the last one. This
   one does change structure, so check the expression's result is the same
   with a test run.
6. **Update the flow** through the build tool, validating first. The API
   rejects an invalid definition; fix it, never bypass it.
7. **Then run `verify-flow-in-designer`.** Formatting changed the flow, so the
   designer gets the last word.
8. **Test-send once** where the flow can run safely (a development
   environment, a test recipient) and compare the email with the one before.

## Prevent it next time

When building a flow with an email or a request body, write it this way from
the start: the template in a named Compose, formatted, the action referencing
it. One-line HTML is a symptom of building for the API rather than for the
person who maintains the flow.

## Report

What was formatted, what moved into which Compose, which expressions were
split, and any string left alone because it couldn't be proven — with the
formatted definition's path in the working directory.

## Calibration

**"The email body is a wall of HTML"** → steps 1–8 on that flow.

**An agent just built a flow with an HTML email** → this skill, then `verify-flow-in-designer`.

**A string the script couldn't prove** → leave it; say which and why. Never hand-format around the proof.

**Classic HTML-table emails** → keep the inline styles. Email clients ignore or strip `<style>` blocks, so pulling styles out would break the email; readable layout is the goal, not shorter CSS.
