# Microsoft references

The **only** place in this plugin that names Microsoft plugin commands, MCP
servers, or file layouts. Skills state methodology; when they need Microsoft
mechanics, they point here.

**Verified 2026-07-25; tool map added 2026-11-04; command-bar icons verified 2026-11-12. Agent design moved to the design plugin (2026-11-17); designer validation added 2026-12-07; connection sign-in added 2026-12-28.**

---

## Command-bar icons (model-driven-ux entry 1)

Per Microsoft Learn, *Customize the command bar using command designer*: a
command's **Icon** can be "any system icons or web resource SVG files".

Every **modern** command is a row in the Dataverse `appaction` table
(*App Action (appaction) table reference*). The columns that matter:

| Column | Holds |
|---|---|
| `fonticon` | System icon chosen in the designer (string) |
| `iconwebresourceid` | SVG web resource used instead (lookup to `webresource`) |
| `buttonlabeltext` | Label |
| `buttontooltiptitle`, `buttontooltipdescription` | Tooltip |
| `buttonaccessibilitytext` | Screen-reader text |
| `appmoduleid`, `contextentity`, `location` | Which app, table and command bar |

**The audit:** query `appaction` for the app, filtered to rows where
`fonticon` is null **and** `_iconwebresourceid_value` is null — those are the
buttons with no icon. Group the rest by `fonticon` per command bar to find one
icon reused for different actions. Classic (ribbon) commands are not in this
table and can't be edited in the command designer.

**Fixing:** in the designer, or by writing `fonticon` through the Web API. The
value format isn't documented on the reference page, so read it from a button
that already shows the right icon and copy that format rather than guessing.

**SVG icons** (Learn, *Image web resources*): use SVG over PNG/JPG; leave out
hard-coded fills and use `fill="currentColor"` so the app applies theme
colours and contrast; set `width`, `height` and `viewBox` on the `svg` element.

## Generative-page modal dialog mechanics (model-driven-ux entry 2)

On pages built with Microsoft's generative-page tooling (the `model-apps`
plugin's genpage), the Fluent `Dialog` default is `modalType="non-modal"`. To
make a focused-task dialog modal without the scrim bleeding into the app
shell: pass `mountNode` to the `DialogSurface` and make the page root a
containing block (`position: relative; contain: layout`) — then
`modalType="modal"` clips the scrim to the page region. The genpage rules
permit `modalType="modal"` under exactly these conditions. These are
plugin-specific mechanics and may change with that plugin — re-verify against
its current reference docs when applying.

## Verifying platform behaviour against Microsoft Learn

Where a convention cites platform mechanics (metadata actions, solution
component behaviours), verify against live Learn before relying on details:
the **Microsoft Learn MCP server** where available in the session (remote,
no-auth, `https://learn.microsoft.com/api/mcp` — a plain fetch returns 405,
which means *alive*), otherwise a web fetch of `learn.microsoft.com`.

Useful anchors:

- statecode/statuscode metadata actions: search Learn for `InsertStatusValue UpdateStateValue`
- Solution components & root behaviour: search Learn for `AddSolutionComponent rootcomponentbehavior`

## Tool map (tool-selection)

Concrete tools behind each rung of the tool-selection ladder. Re-check against
the installed plugins — Microsoft add and rename tools often.

| Rung | Workload | Tool |
|---|---|---|
| 1 — purpose-built | Cloud flows | `power-automate` plugin (FlowAgent MCP server: build, edit, validate, run, debug) |
| 1 | Dataverse | `dataverse` plugin (`dv-*` skills; Dataverse MCP, Python SDK and pac underneath) |
| 1 | Canvas apps | `canvas-apps` plugin (canvas authoring MCP server) |
| 1 | Model-driven apps, generative pages | `model-apps` plugin |
| 1 | Power Pages | `power-pages` plugin |
| 1 | Copilot Studio | `msagent-assistant` plugin with the Copilot Studio CLI (`msagent`) |
| 1 | PCF | `pcf` plugin |
| 2 — SDK / API / CLI | Dataverse data and schema | Dataverse Python SDK (`PowerPlatform-Dataverse-Client`) or the Web API; for bulk work use batching — search Learn for `Dataverse Web API batch requests` and `CreateMultiple UpdateMultiple` |
| 2 | Solutions, environments, auth, components | `pac` CLI (`pac solution`, `pac admin`, `pac auth`, `pac pcf`); native Power Platform pipelines for promotion |
| 2 | Azure resources and sign-in | `az` CLI |
| 3 — browser | UI-only settings, visual checks, user's-eye testing | Playwright MCP — bundled by `model-apps` and `power-pages`; standalone registration in the workstation plugin's toolchain manifest |
| — | Platform facts | Microsoft Learn MCP server (see above) |

Microsoft's own Power Pages guidance makes the cost point concretely: each
Playwright MCP navigation returns a full page snapshot, so batch browser work
into as few calls as possible when the browser *is* the right tool.

## Connection sign-in (flow-conventions)

Verified 2026-12-28 against the `power-automate` plugin 3.2.15 (its `setup`
skill and FlowAgent server code). Re-check when the plugin updates.

FlowAgent uses **two sign-ins**: the Azure CLI's for flows, runs and
environments, and its own for connections. `az login` doesn't fill the second.

| | Tools |
|---|---|
| **Check — never opens a browser** | `list_accounts` |
| Need the connection sign-in | `list_connections`, `test_connection`, `fix_connection`, `delete_connection`, `pick_or_create_connection`, `preflight_flow`; `resolve_refs`, `scaffold_flow` and `resolve_params` when they have to look a connection up |
| Don't need it | `get_flow`, `validate_flow`, `whoami` |

**Read the check.** `effectiveConnectivityIdentity: null` with `accounts: []`
means nothing is saved, and the next tool in the second row will open a
browser and wait. `nextSignIn` names the account it will ask for. A name under
`preferredAccount` is only a preference, not a sign-in. `whoami` succeeding
proves the Azure sign-in only.

**Route A — sign in (the lasting fix).** Needs the user at the computer the
tools run on. Tell them a Microsoft sign-in window is about to open and for
which account, get their go-ahead, then call `list_connections`. Run
`list_accounts` again to confirm it saved; later sessions reuse it until it
expires or is cleared.

**Route B — list connections without it (read-only).** For when the user is
away or can't sign in. Uses the Azure CLI sign-in; commercial cloud. Check
`az account show` names the right tenant first. In PowerShell write
`` `$filter `` instead of `\$filter`:

```bash
az rest --method get --resource "https://service.powerapps.com/" --url "https://api.powerapps.com/providers/Microsoft.PowerApps/connections" --url-parameters "api-version=2016-11-01" "\$filter=environment eq '<environment-id>'" --query "value[].{id:name,connector:properties.apiId,status:properties.statuses[0].status}" -o json
```

`id` is the connection name a flow definition needs; use only ones whose
`status` is `Connected`. Creating or repairing a connection still needs route
A or the maker portal.

**The guard.** `hooks/hooks.json` runs `scripts/connection-sign-in-guard.js`
before those tools and refuses the call, with the reason, when nothing is saved
for the Azure CLI's current tenant. For route A, once the user agrees, run it
with `--allow-sign-in`: that lets one call through. It can't see an expired
sign-in, so the check above still matters. No hook support → the skill's own
check does the job.

**Already stuck?** Stop the call. Retrying, `reconnect` and `switch_account`
all queue behind the waiting sign-in; finishing the sign-in or restarting the
agent clears it.

## Designer validation (verify-flow-in-designer)

Verified 2026-12-07 against Microsoft Learn: *Explore the cloud flows
designer*, *Find and fix errors with flow checker*, *Troubleshoot cloud flow
errors*, *Cloud flow error code reference*, *Classic designer vs. new
designer*. Control names come from those pages; confirm them in the live
accessibility snapshot, as the designer changes often.

**Opening the flow.** The flow's details page,
`https://make.powerautomate.com/environments/<environmentId>/flows/<flowId>/details`,
then **Edit**. Learn: the new designer isn't available from Solution
Explorer, Power Apps or Teams — open flows from their details page. Adding
`v3=false` to the designer URL forces the classic designer; don't use it to
hide a new-designer rejection.

**What the designer shows.**

| Control / signal | Meaning |
|---|---|
| **Flow checker** (stethoscope icon, command bar) | Opens the panel of errors and warnings, each pointing to its action; *No errors found* when clean. Opens by itself when a save finds errors |
| Red outline / red error on a card | The card that failed; its configuration pane shows the field-level message in red |
| **Save** → *"Your flow is ready to go. We recommend you test it"*, green tick | Saved |
| **Save** → description + red **X**, upper left | Save failed; the error also appears on the card |
| **Save draft** (solution-aware flows) | Saves even with errors — proves nothing |
| **Publish** (solution-aware flows) | Makes the draft live; the real gate for a solution flow |
| **Recover flow** (command bar) | The browser holds an unsaved copy from a failed save; loading it overrides the saved version when next saved |
| Expand/Collapse, Search (canvas, bottom left, pane closed) | Expand all groups; find an operation by name |
| **Code View** tab (configuration pane) | The selected card's JSON |

Known issues (Learn): complex flows open with every branch collapsed; Save
can fail silently — wait for the confirmation message; comments can break
saving (use action notes).

**Flows the new designer can't open** (Learn, *Limitations and known issues*):
triggers *When a flow is run from business process flow* (Dataverse),
Microsoft 365 Compliance triggers, *When Power Pages calls a flow*, the Power
Apps **v1** trigger (use PowerAppsV2); the **Perform a changeset request**
group; a solution flow using connections instead of connection references;
the older non-OpenAPI connection format (an action whose code has a `method`
parameter).

**Design-time error codes** (Learn, *Cloud flow error code reference*):
`InvalidTemplate` (expression or action configuration — unmatched brackets,
a reference to an action name that doesn't exist, wrong argument count,
invisible Unicode from pasted text), `FlowCheckerError` (required field empty,
no connection selected, dynamic content from a parallel branch, incomplete
trigger inputs), `DuplicateActionName`, `MissingRequiredProperty`.

**Playwright MCP tools** (`microsoft/playwright-mcp`; bundled by the
`model-apps` and `power-pages` plugins, standalone registration in the
workstation plugin's toolchain manifest): `browser_navigate`,
`browser_snapshot` (the accessibility tree — read errors from this),
`browser_click`, `browser_wait_for`, `browser_take_screenshot`,
`browser_network_requests` (the failed save request and its error body),
`browser_console_messages`, `browser_handle_dialog` (decline the
keep-a-copy prompt when leaving with unsaved changes). The browser profile
persists sign-ins between sessions.

**Fetching and fixing the definition** — Microsoft's `power-automate` plugin
(FlowAgent MCP server): `get_flow` (definition), `edit_flow` / `update_flow`
(change it), `validate_flow` / `preflight_flow` (API-side checks before
saving), `list_backups` / `restore_backup` (roll back). Its validation is the
API's; the designer check above is what it can't see.

**Where dumped code sits (format-flow-code).** Action inputs live under each
action's `inputs`; for connector actions (`OpenApiConnection`) the fields are
under `inputs.parameters`, keyed by the operation's parameter path — Office
365 Outlook *Send an email (V2)* (`SendEmailV2`): `emailMessage/To`,
`emailMessage/Subject`, `emailMessage/Body` (HTML). HTTP: `inputs.body`.
Actions nest under `actions` (Scope, Condition, Apply to each, Do until),
`else.actions` (Condition), `cases.<name>.actions` and `default.actions`
(Switch); run order is each action's `runAfter`. A **Compose** action is
`{ "type": "Compose", "inputs": … }`, referenced as `@outputs('<name>')`, or
`@{outputs('<name>')}` inside a string.

## Marketplace registration

Inside a Claude Code or GitHub Copilot CLI session:

```
/plugin marketplace add Powercademy/powercademy-skills
/plugin install conventions@powercademy-skills
```

The bootstrapper at `scripts/install.js` in this repo handles both
marketplaces in one pass.
