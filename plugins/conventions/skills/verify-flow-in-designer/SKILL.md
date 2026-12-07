---
name: verify-flow-in-designer
description: >
  Use this skill before Playwright or any browser opens a Power Automate cloud flow, and as the last step after any tool builds or edits one. It opens the flow in the designer through the Playwright MCP server, proves the designer accepts it - no red cards, no Flow checker errors, nothing blocking Save or Publish - fixes what it rejects and checks again. A definition can be logically right, pass the API's validation and still be refused by the designer; this is the visual check that catches it. Trigger on "check the flow in the designer with Playwright", "visual errors in the designer", "verify the flow visually", "I can't save it in the designer", "the designer won't save my flow", "save failed", "flow checker shows errors", "red error on the card", "it works in the API but not in the designer", "publish is failing", "the flow won't open in the new designer". If a flow was just built or edited and nobody has looked at it in the designer, trigger. When in doubt, trigger.
---

# Verify a flow in the designer

An agent builds a flow through the API. The API validates the definition and
accepts it. Then a maker opens it in the designer and it won't save: a card is
red, Flow checker lists errors, or Save fails with a banner. The flow was
logically right; the designer didn't like it. A red card on a flow that runs
isn't proof it's broken at run time — it is proof the next person to open it
can't save their changes. This skill closes that gap: it
opens the flow the way a maker would, reads what the designer says, fixes it,
and checks again until the designer accepts it.

Microsoft's mechanics — the designer's URLs and controls, the Playwright MCP
server's tools, the build tool's commands — are in
`${PLUGIN_ROOT}/shared/microsoft-refs.md` (*Designer validation*). Read it
before starting.

---

## Before you open the browser

- **Playwright MCP must be available** in this runtime. If it isn't, say so
  and point to the workstation plugin's `check-setup`; until then, ask the
  user to open the flow and run Flow checker themselves.
- **The user signs in, not you.** The Playwright browser has its own profile.
  If a Microsoft sign-in or account picker appears, stop and ask them to
  complete it in that window. Never type credentials, and never pick between
  accounts for them — a consultant's browser often holds client tenants.
- **Know which flow, which environment.** The flow ID and environment from the
  build step. If the environment is production, the checks below are fine;
  saving or publishing from the designer needs the user's explicit yes first.

## The check

1. **Open the flow in the new designer** from its details page (not from a
   solution's object list — the new designer isn't available there). Wait for
   the canvas to finish loading.
2. **Load what was saved, not a leftover.** If the command bar offers
   *Recover flow*, the browser holds an unsaved copy from an earlier attempt.
   Don't recover it — reload, and work from the saved version.
3. **Can it open at all?** If the designer says the flow can't be opened in
   the new designer, that's the finding: the definition uses something the new
   designer doesn't support (some triggers, the older non-OpenAPI connection
   format). Fix the definition; don't fall back to the classic designer to
   hide it.
4. **Expand everything.** The designer collapses scopes, conditions, loops and
   switches; a red card inside a collapsed branch is invisible. Use the
   canvas's expand-all control.
5. **Read the page through the accessibility snapshot**, not by eye: every
   card's name and any error state on it, the Flow checker button and its
   count, banners. Take a screenshot as evidence alongside it.
6. **Open Flow checker** and record every error and warning: the message,
   and the action it points to. Errors block saving; warnings don't, but list
   them.
7. **Open each flagged card** and read the field-level message in its
   configuration pane (required field empty, invalid expression, connection
   not selected, a parameter the designer doesn't recognise).

**Clean means:** Flow checker says no errors, no card shows an error, and no
banner reports one.

## Prove it saves

Flow checker is the designer's own gate, but the real test is a save. When the
user agrees, or the flow is the one just built in a development environment:

- **Change nothing in the designer, then save** — Save, or for a
  solution-aware flow **Publish**. *Save draft* accepts a flow with errors, so
  it proves nothing.
- **Wait for the explicit confirmation** message. No message means it didn't
  save; the designer is known to fail silently.
- If it fails, the banner, and the failed save request in the browser's
  network log, carry the error code and the full message — usually more
  precise than the card.
- **Then fetch the definition again and compare it with what was built.** The
  designer rewrites some things on save (metadata, parameter shapes). That's
  expected; an action, input or expression that went missing is not — report
  it.

## Fixing what it rejects

Fix the cause, then run the check again from step 1. Stop after three rounds
and report what's left, with the evidence.

- **The definition is the source of truth.** Most rejections are fixed in the
  definition, with the same tool that built the flow: correct it, validate it
  with that tool, then reload the designer. A fix made only in the designer
  drifts from what the build tool and the repo think the flow is.
- **Some fixes exist only in the designer**: selecting a connection, picking
  a value from a dropdown the designer loads at run time, re-adding an action
  so the designer picks up a changed schema. Do those through Playwright,
  save, then fetch the definition so the source matches what the designer
  saved.
- **Never fix by deleting.** Removing an action, an input or a branch to make
  a card go green changes what the flow does. If the only way to satisfy the
  designer is to change behaviour, stop and ask.
- **Leave the browser clean.** If you navigate away with unsaved changes the
  designer offers to keep a browser copy — decline, so the next check doesn't
  load a stale one.

## Report

One short table: each finding, where it was, what fixed it, and whether the
fix was in the definition or the designer. Then the evidence — the clean Flow
checker and the save confirmation, as screenshots in the working directory
with their paths. If a rejection looked like a pattern worth keeping, say so;
it goes into the flow gotchas log (`flow-conventions`) when the user asks.

## Calibration

**"Build a flow that…" (any build tool)** → build, then this skill as the last step.

**"The designer won't save my flow"** → start at step 1 on their flow; find the cause before changing anything.

**A flow in production** → the check is read-only and fine; saving or publishing waits for the user's yes.

**No Playwright MCP** → say so, point to `check-setup`, and give the user the steps to check it themselves.
