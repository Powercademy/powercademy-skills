# Changelog

All notable changes to this marketplace are documented here.
Versioning follows [semver](https://semver.org/).

## [Unreleased]

### Changed

- **Licensing facts updated (licensing 0.1.2)** after Microsoft changed two
  Learn pages: usage-based billing for Copilot Credits, and Copilot Studio
  standard harness licensing. No prices or rates changed.
  - Changed `copilot-usage-billed-services`: the list of services billed by
    usage now also names Copilot Agents with Work IQ, Opal, Clipchamp video
    creation, Teams consecutive interpretation and Intelligent Call
    Delegation, Windows 365 Agent, the Sales Development agent, the Service
    Agent (preview) and Microsoft's contact centre intelligence service.
  - Added `copilot-studio-m365-spending-opt-in`: managing Copilot Studio
    spending in the Microsoft 365 admin center is opt-in.
  - Added `copilot-managed-runtime-build-and-run`: building and running
    Copilot Managed Runtime apps are governed by separate spending policies.
  - Added `copilot-cost-management-api`: the API reports credits, not money.
  - Added `copilot-studio-payg-setting-does-not-block`: the pay-as-you-go
    users setting grants access but doesn't revoke it.

## [0.25.1] — 2026-12-28

### Fixed

- **Flow builds no longer freeze silently on connections.** Microsoft's Power
  Automate tooling signs in to connections separately from the Azure CLI.
  With nothing saved, the first connection call opens a browser window and
  waits with no time limit and no message.
  - conventions 0.10.1: `flow-conventions` checks that sign-in before the
    first connection call and tells the user when it's missing, with a
    read-only way to list connections in the meantime. New entry in the flow
    gotchas log.
  - conventions also gains an optional safety net, this repo's first hook: with
    no sign-in saved, those calls are refused with an explanation instead of
    waiting. Trigger tests showed why it's needed: asked to build a flow or
    list connections, Copilot CLI often went to Microsoft's tools without
    loading `flow-conventions`. On any error the hook steps aside.
  - workstation 0.8.4: `check-setup` reports the sign-in on the connection
    card, and `setup-workstation` tells the user to expect it after the
    restart.

## [0.25.0] — 2026-12-21

### Added

- **`licensing` plugin (0.1.1)** — licensing now has its own plugin, installed
  with the core set by `setup-workstation` and flagged by `check-setup` when
  missing.
- **`copilot-licensing`** — what Microsoft's Copilot products and agents cost
  and who pays: what a Microsoft Copilot licence (formerly Microsoft 365
  Copilot) includes and which users it already covers, what a Copilot Studio
  agent consumes by harness, channel and feature, and which way of buying
  Copilot Credits fits. Produces a cost estimate with the arithmetic shown.
- **53 new facts from 7 new verified sources**: Microsoft's Copilot Credits
  Guide, and six Microsoft Learn pages (Copilot Studio billing rates, standard
  harness licensing and usage-based billing; the Microsoft Copilot overview,
  licence options and usage-based billing). The facts file now holds 142 facts
  from 4 guides and 10 Learn pages, all re-checked weekly.
- A `rate` kind for consumption rates (credits per call, per minute, per
  1,000 tokens). The lint requires every number a rate claims to be in its
  evidence, as it already did for prices.

### Changed

- **`power-platform-licensing` moved** from the design plugin to the licensing
  plugin, with its facts and freshness check. Copilot Studio and Copilot
  Credits questions now go to `copilot-licensing`.
- design 0.5.1: `agent-design` hands its cost step to `copilot-licensing`, and
  questions that are only about cost now trigger `copilot-licensing` directly;
  the hand-kept "who pays" and credit-rate tables are gone from its
  references, replaced by verified facts.
- workstation 0.8.3: the core plugin set is workstation, conventions, design
  and licensing.
- The licensing watch, its lint, and the `update-licensing-facts` contributor
  skill point at `plugins/licensing/`; a drafted update bumps the licensing
  plugin's version.

### Upgrading

- Run "check my setup" (or `setup-workstation`) to install the `licensing`
  plugin, or install `licensing@powercademy-skills` directly. Updating the
  design plugin removes `power-platform-licensing` from it.

### Not covered

- The per-user price of the Microsoft Copilot licence: it is not in any
  licensing guide. The skill says so and points to Microsoft's pricing page.
- Microsoft's per-task consumption estimates for Cowork, the Microsoft Copilot
  harness and customer conversations, which the guide publishes as diagrams.

## [0.24.0] — 2026-12-21

### Retired

- **`pcf-conventions`** (conventions 0.10.0) and **`plan-canvas-app`**
  (design 0.4.0) are withdrawn, with their logs (`pcf-gotchas.md`,
  `canvas-gotchas.md`) and the canvas sections of the design plugin's
  Microsoft references. Building PCF controls and canvas apps stays with
  Microsoft's `pcf` and `canvas-apps` plugins; nothing in this marketplace
  now covers the decisions before them (is PCF the right tool, delegation
  strategy at real data volumes). The files remain in git history up to
  v0.23.0.
- The design plugin is now `agent-design` and `power-platform-licensing`;
  conventions is `dataverse-conventions`, `flow-conventions`,
  `model-driven-ux`, `tool-selection`, `verify-flow-in-designer` and
  `format-flow-code`.

### Changed

- workstation 0.8.2: the canvas and PCF workloads' "try first" prompts now
  suit Microsoft's build tooling, and the notes on earlier retired plugins no
  longer point at the withdrawn skills.

## [0.23.0] — 2026-12-21

### Changed

- **design 0.3.0 — Microsoft Learn is now a verified source for licensing
  facts**, alongside the licensing guides. The first real question put to the
  skill needed Learn for most of its answer (how the pay-as-you-go meter
  counts, what Microsoft 365 rights cover), so Learn pages are now watched and
  checked the same way as the guides: fetched as markdown, fingerprinted by
  content, every fact's evidence re-verified weekly, and a change opens the
  same issue and drafted pull request.
- **Four Learn pages added as sources, and 14 facts** (89 in total): how
  pay-as-you-go counts and who is not charged, what it needs to set up, its
  Power Automate meters, where its Dataverse capacity comes from; who can
  still buy the per app subscription; what Microsoft 365 rights cover; what
  makes an app premium; model-driven apps premium by default; and the February
  2027 enforcement of Power Apps licensing.
- **The Microsoft 365 plans that include Power Apps rights** are captured from
  the guide's Appendix B as the first `manual` fact: read by a person from a
  tick-mark table that can't be checked by text, and flagged for re-reading
  whenever the guide changes.
- The freshness check the skill runs before answering now covers the Learn
  pages too, and names which source changed, so only facts from that source
  need verifying live.
- Facts file schema 2: `guides` became `sources` (each with a `type`), and a
  fact's `guide` became `source`.

## [0.22.0] — 2026-12-21

### Added

- **design 0.2.0 — `power-platform-licensing`.** Licensing answers from
  Microsoft's current Power Platform, Copilot Studio and Dynamics 365 licensing
  guides, never from memory. The skill may state only what is in
  `plugins/design/shared/licensing-facts.json` or what it has just verified
  live; it cites the guide and edition, gives prices as dated US list prices,
  and says so when it can't confirm something. Before answering it checks
  (one request per guide, nothing downloaded) whether Microsoft has published
  a newer guide than the facts were verified against. For a whole solution it
  works through what triggers licensing and writes `licensing-summary.md`.
- **75 licensing facts** from the December 2026 editions, each with evidence:
  groups of names and numbers that must appear together in the guide. The
  Power Platform and Copilot Studio guides were read in full; Dynamics 365 is
  headline list prices only for now (the file's `coverage` says what is not
  captured).
- **Licensing watch** (`scripts/watch/licensing-watch.js`, weekly in CI, no
  model): downloads the guides, fingerprints them, and re-checks every fact's
  evidence. When a guide changes or a fact stops holding it opens an issue
  with Microsoft's change-log rows for the new edition, new and removed
  headings, and the facts that fail. Nothing extracted from a guide is
  committed.
- **Drafted updates.** With an `ANTHROPIC_API_KEY` secret, the same workflow
  has an agent draft the fact updates on a branch (the
  `update-licensing-facts` repo skill), then proves them deterministically —
  every fact verified against the guides, only the allowed files changed, lint
  and tests green — and opens a pull request for review. It runs on the
  schedule and by hand only, never on pull requests, with a per-run spend cap.
- A lint check that no fact ships without a source, checkable evidence, and
  every dollar figure it claims; tests for the watch logic.

### Changed

- `agent-design` and `pcf-conventions` (conventions 0.9.1) point licence and
  price questions at the new skill.
- A failed agent test run in the fresh-machine workflow now opens an issue,
  so an expired or capped API key can't fail silently.
- CLAUDE.md: the licensing facts are the second permitted data file.

## [0.21.0] — 2026-12-07

### Added

- **conventions 0.9.0 — `format-flow-code`.** Coding agents write a whole HTML
  email on one line in the Send email body, or a JSON request body as one
  string: it runs, and nobody can maintain it. A script
  (`plugins/conventions/scripts/format-flow-code.js`) formats the flow
  definition: HTML indented around block tags only (inline runs, `<pre>`,
  `<style>` untouched), JSON indented, every `@{...}` token protected byte for
  byte, long templates moved into a named Compose wired into the run order,
  long expressions listed to split by hand. Each change is proven equivalent
  before it's written; anything unproven is left alone. Tests in
  `scripts/test/format-flow-code.test.js` run in CI.
- **flow-conventions** now finishes every agent build with `format-flow-code`,
  then `verify-flow-in-designer`.

## [0.20.0] — 2026-12-07

### Added

- **conventions 0.8.3 — `verify-flow-in-designer`.** A flow can be logically
  right, pass the API's validation and still be refused by the Power Automate
  designer, so the next maker can't save it. The new skill runs as the last
  step of any agent build: it opens the flow in the new designer through the
  Playwright MCP server, ignores a stale *Recover flow* copy, expands every
  branch, reads Flow checker and every card from the accessibility snapshot,
  proves the flow saves (Publish for a solution flow — *Save draft* accepts
  errors), and fixes what the designer rejects, in the definition with the
  build tool where it can and in the designer only where it must, then
  checks again (three rounds at most). It never fixes by deleting, never
  signs in or picks an account for the user, and asks before saving in
  production. Mechanics, from Microsoft Learn, are in conventions'
  `microsoft-refs.md`.
- **flow-conventions** now ends every agent build with that check, and its
  "a red badge isn't proof it's broken" rule says what a red badge *does*
  prove: the next maker can't save.

### Changed

- **workstation 0.8.1** — the flows workload brings the Playwright MCP server
  (skipped where a plugin already bundles it), because the designer check
  needs it.

## [0.19.0] — 2026-11-28

The workstation now sets up what the AI-Accelerated Power Platform Masterclass
install guides set up, in both runtimes, and proves the connections work.

### Changed

- **workstation 0.8.0 — Copilot Studio through the Copilot Studio CLI.** The
  Copilot Studio workload now installs the Copilot Studio CLI (`msagent`),
  Microsoft's `msagent-assistant` plugin (`microsoft/AgentHosting.Cli`) and
  the Copilot Studio MCP server. The older `copilot-studio` and `mcs-assistant`
  plugins are listed as superseded: setup and check-setup offer to remove them,
  never force it. The standard/harness question is gone.
- **Dataverse MCP server** registered per runtime from the user's own
  environment URL — straight to `/api/mcp` in Copilot CLI, through Microsoft's
  local proxy in Claude Code, as Microsoft Learn documents.
- **Dataverse plugin from one marketplace per runtime**: Anthropic's official
  marketplace for Claude Code, awesome-copilot (built into Copilot CLI) for
  Copilot, as the Dataverse-skills README directs. Previously Copilot CLI
  pointed at power-platform-skills, which Microsoft's own installer leaves
  Dataverse out of.
- **Sign-ins** add the Copilot Studio CLI profile and environment, the VS Code
  extensions, and a check that `pac env who` names the user's own environment
  — never a shared or production one.
- **Connections are tested, not assumed.** check-setup lists Dataverse tables,
  queries Learn and lists Copilot Studio environments; setup-workstation ends
  by sending the user there after the restart, since new MCP servers can't be
  tested before it.
- **Admin request.** Blocks only an admin can lift — the Dataverse MCP client
  per runtime, tenant consent for Microsoft's Dataverse CLI app, Copilot CLI
  and MCP policies — are written to `admin-request.md`, only when one is
  actually blocking.
- **Desktop apps and VS Code agents.** The Claude desktop app and the GitHub
  Copilot app (winget / Homebrew) for whichever runtime is present, and the
  Claude Code VS Code extension with the Copilot Studio workload. PowerShell 7
  is now a bootstrap item on Windows: Copilot CLI won't run in Windows
  PowerShell 5.1.
- **Marketplace auto-update** turned on for every marketplace we install from,
  in both runtimes (`scripts/marketplace-auto-update.js`); the health report
  flags any that aren't.
- **The pac CLI's MCP server is removed, not recommended** (manifest `avoid`):
  its tool names break requests to Claude models.
- Copilot CLI MCP servers are registered with `copilot mcp add` rather than
  the interactive `/mcp add`, so the smoke test registers them in both
  runtimes.
- **design 0.1.1, conventions 0.7.1** — the Copilot Studio hand-off points at
  `msagent-assistant`.

### Testing

- The fresh-machine agent job now runs the real skill in **both** runtimes
  (Claude Code and GitHub Copilot CLI), on the weekly schedule and on demand.
  A runtime without its secret is reported as **skipped**, with a warning —
  until now the Claude job skipped silently and showed green.

## [0.18.0] — 2026-11-17

Plugins regrouped so each name says what kind of help is inside. **Skill names
are unchanged** — triggers and evals behave as before; only the plugin prefix
moves (e.g. `conventions:agent-design` → `design:agent-design`).

### Changed

- **`doctor` → `workstation`** (0.7.0): setup-workstation and check-setup,
  unchanged. The first thing everyone runs now has a name that says so.
- **New `design` plugin** (0.1.0) — the consultants run before building:
  `agent-design` (from conventions) and `plan-canvas-app` (from
  canvas-planner, which is retired). Canvas's gotchas file is now
  `canvas-gotchas.md`; the Learn MCP server the plugin bundles comes with it.
- **`conventions`** (0.7.0) is now only rules: dataverse-, flow-,
  pcf-conventions, model-driven-ux, tool-selection.
- **`writing-skills` leaves the marketplace** and becomes a repo skill in
  `.claude/skills/` — both runtimes load it when working in a clone of this
  repo; users never get it. It was contributor guidance shipped to everyone,
  and half of it repeated the platforms' own skill-authoring guidance. Now
  trimmed to what they don't cover (dual-runtime traps, where a skill
  belongs, redaction, review) and points to theirs for the general craft. The
  lint now checks repo skills too; its trigger eval runs from the repo root.
- **Leaner skills — no mandatory methodology.** Skills no longer have to
  carry their own preflight, risk-tier checkpoints, lesson prompts or a
  restated tool ladder; it added work the agent had to wade through without
  changing outcomes. 322 lines removed:
  - The ALM and canvas preflight files are gone. Tooling and sign-in belong to
    check-setup; the skill-specific parts (map the estate, find production,
    real data volumes) moved into the skills' first step.
  - **alm 0.3.0:** promote-solution keeps **one hard stop — explicit approval
    for the production import** — and drops the 🟢/🟡/🔴 checkpoint blocks and
    "send me" pastes for plain checks. It recommends a rehearsal in test
    rather than insisting on one.
  - plan-canvas-app's checkpoints become plain tests at real volumes.
  - Conventions add a lesson when the user asks; skills no longer offer to
    record lessons mid-task.
  - writing-skills, CLAUDE.md and SECURITY.md now require only explicit
    approval before something irreversible.
- docs/copilot-setup.md's worked example used the retired flow-builder; it
  now shows design-alm-process.
- Core install is now workstation + conventions + design.
- `doctor` and `canvas-planner` join the manifest's `retired` list:
  check-setup and setup-workstation swap them for workstation and design
  wherever they're installed.
- CLAUDE.md gains "Where a skill belongs" — the four plugin roles, and where contributor-only skills live.
- Installer, smoke test, upstream watch, workflows, evals and docs follow the
  new paths.

## [0.17.0] — 2026-11-17

From a four-day client workshop on AI-assisted delivery, and a full
deep-dive into Microsoft's power-platform-skills and power-cat-skills.

### Added

- **`agent-design`** (conventions 0.6.0) — the calls to make before a Copilot
  Studio agent is authored: agent or workflow (no agent is often right);
  which harness — standard, Microsoft Copilot harness, Customer Conversation,
  Agent Builder or Foundry — by task weight, not novelty; knowledge vs tools
  vs workflows vs skills vs connected agents; who pays (Microsoft 365 Copilot
  licence coverage vs Copilot Credits) and a monthly estimate; environment
  and data-policy fit; a written design; then hand-off to Microsoft's
  Copilot Studio Architect / Author / Advisor. Billing rates, licence
  coverage and harness guidance verified against Microsoft Learn and kept in
  conventions' `microsoft-refs.md`. Nobody else covers these before-authoring
  decisions: Microsoft's tooling maps components and writes YAML, Power CAT's
  architecture advisor picks the product.
- **Flow lessons** (flow-conventions) — new sections *Flows built by an
  agent* (designer validation lags the runtime: `sort()`, a documented
  function, flagged as unknown; saving an agent-built flow in the designer can
  rewrite it; use the standard approval action; check connection references)
  and *Flows with an AI step* (fetch and filter first, structured output,
  don't generate when there's nothing to say, flag bad source data, keep a
  person in the loop until trusted).
- **Data policies** (alm 0.2.0) — design-alm-process treats data policies
  and advanced connector policies as an input to environment design (agents,
  agent flows and approvals are what restrictive policies block; Default's
  group is usually strictest; build in a dedicated dev environment);
  promote-solution pre-flights the target's policies and which environment
  the tooling is actually connected to. New gotchas section, verified against
  Learn.
- Eval scenario for agent-design.

### Changed — from the deep-dive

- **plan-canvas-app** (canvas-planner 0.2.2) hands whole-app audits of an
  existing app to Power CAT's `analyze-canvas-performance`; planning stays
  ours.
- **model-driven-ux**: applies when Microsoft's app builder writes command
  bars (its icon defaults to empty).
- **dataverse-conventions** entry 2 notes Microsoft's metadata skill now asks
  for solution and prefix; the judgement is reusing the org's prefix.
- **Roadmap**: the cross-repo "orchestrator" is dropped — Power CAT's
  `powercat-skills-router` now routes across both Microsoft marketplaces.
- **Landscape doc** refreshed: 11 + 15 plugins inventoried, verdicts for
  every shipped skill, routing table. Nothing to retire this round.
- Upstream baseline accepted (issue #18): model-apps and process-intelligence
  now need Node 22+, Copilot Studio Python 3.10+ — both under our floors; four
  new Power CAT plugins and two community gallery skills recorded.

## [0.16.0] — 2026-11-17

### Added

- **Workstation health report** (doctor 0.6.0) —
  `plugins/doctor/scripts/workstation-report.js`, read-only, run at the end of
  setup-workstation and check-setup. Writes `workstation-report.md` and a
  rendered `.html`: a **score out of 100** (core toolchain 60, your workloads
  30, recommended 10; outdated or one-runtime-only items earn half) with a
  verdict band and one-line summary on top, the top three fixes with the
  phrase to say, everything installed with versions, the workloads not set up
  yet — what each unlocks, the phrase to add it, links to its docs — then
  recommended extras and integrations. Every manifest item now carries a
  verified `docs` link; every workload an `unlocks` line and a `tryFirst`
  prompt.
- **Azure DevOps, ask-first** — a new `integrations` section in the manifest.
  setup-workstation asks which project-management tool the team uses; for
  Azure DevOps it offers the Azure DevOps MCP server and asks for the
  organisation name before installing. Copilot CLI uses Microsoft's hosted
  remote server; Claude Code uses Microsoft's local server, because the remote
  one needs a custom Entra app registration with admin consent in Claude Code
  (verified against Microsoft Learn).
- Shared read-only check module (`plugins/doctor/scripts/toolchain.js`) used
  by both the health report and the fresh-machine smoke test, so they can't
  disagree; the fresh-machine workflow now also generates the health report
  on every VM.

### Fixed

- **MCP servers registered for the folder, not the user.** The manifest's
  Learn and Playwright commands ran `claude mcp add` without a scope, so the
  server only existed in the folder setup ran in — the "tools vanished in my
  new project folder" problem seen in a client workshop. Now `--scope user`;
  check-setup diagnoses folder scope, parent-folder sessions and servers stuck
  pending approval.
- Upstream watch: `npx -y <package>` no longer reads `-y` as a package;
  URLs with a `{placeholder}` are skipped; manifest docs links are checked
  weekly.
- Smoke test: error text was mangled by a `/s+/` regex that should have been
  `/s+/`.

## [0.15.1] — 2026-11-12

### Fixed

- **dataverse-conventions entry 2: the Web API solution header is
  `MSCRM.SolutionUniqueName`**, not `MSCRM.SolutionName` (#17). Dataverse
  ignores the wrong name, so a component created through the Web API landed
  outside the solution — the exact mistake the entry exists to prevent.
  Verified against Microsoft Learn's table and column definition pages.
  conventions 0.5.1.

## [0.15.0] — 2026-11-12

### Added

- **`model-driven-ux`** (conventions 0.5.0) — UX conventions for model-driven
  apps. Entry 1: every command button built in the command designer has an
  icon that says what it does — meaning first, paired actions get paired icons
  (Fix → closed padlock, Unfix → open padlock), one icon per meaning on a
  command bar, system icon before SVG, and label, tooltip and accessibility
  text set together. Entry 2: focused-task dialogs are modal (moved from
  dataverse-conventions, where it was entry 4).
- One-query command-bar audit: modern commands are rows in Dataverse's
  `appaction` table, so buttons with no icon (`fonticon` and
  `iconwebresourceid` both empty) are listed without clicking through each
  bar. Verified against Microsoft Learn; mechanics in conventions'
  `microsoft-refs.md`.
- Eval scenario for model-driven-ux.

### Changed

- dataverse-conventions: the dialog entry moved out; "schema and data through
  the API" is now entry 4.

## [0.14.0] — 2026-11-04

The right tool for the job.

### Added

- **`tool-selection`** (conventions 0.4.0) — a three-rung ladder for any
  Power Platform task: Microsoft's purpose-built plugin tools and MCP servers
  first; then the Dataverse SDK / Web API, pac CLI or Azure CLI; browser
  automation (Playwright) last — for what has no API, or where the UI itself
  is what's being checked. Covers why the order matters (speed, reliability,
  per-step page snapshots, repeatability, audit), a task → tool → fallback
  table, anti-patterns, and a "say which tool and why" rule. Equally firm the
  other way: never tell the user something can't be done while browser
  automation could do it. Microsoft's skills carry local browser guidance but
  nothing cross-cutting.
- Tool map in conventions' `microsoft-refs.md` naming the concrete tool per
  rung.
- Eval scenario for tool-selection.

### Changed

- The rule is woven into the skills that act: **promote-solution** (promote
  with the CLI or pipelines, not by clicking — alm 0.1.1), **plan-canvas-app**
  (don't drive Studio to build what the authoring tooling writes —
  canvas-planner 0.2.1), **dataverse-conventions** (new entry 5: schema and
  data through the API, not the maker portal), **flow-conventions** and
  **pcf-conventions**.
- **writing-skills** and **CLAUDE.md**: "right tool for the job" is now a house
  rule for every skill that acts on a tenant.

## [0.13.1] — 2026-10-14

### Fixed

- PCF workload: Microsoft's pcf plugin no longer depends on the Node item.
  On Linux the Node 24 upgrade is manual, so the dependency blocked pcf even
  though it only needs Node 20+ (caught by the fresh-machine run). doctor 0.5.3.

## [0.13.0] — 2026-10-14

### Removed

- **pcf-builder retired** (`build-pcf-control`). Microsoft added a `pcf` plugin
  to power-platform-skills (preview, 2026-10-14) that builds, tests,
  diagnoses, upgrades, deploys and verifies PCF controls from
  Microsoft-maintained templates and recipes. The upstream watch flagged it
  the same day. Already installed? doctor offers to uninstall it via the
  manifest's `retired` list.

### Added

- **`pcf-conventions`** (conventions 0.3.0) — pcf-builder's judgement lives on
  as a consult-alongside skill: the decision gate (out-of-the-box, canvas
  component or generative page before PCF), the control-type choice, and the
  PCF gotchas log (version bump or the cached bundle keeps rendering, dev push
  isn't ALM, manifest binding, lifecycle traps, harness vs real host, the
  premium-licensing trap, bundle weight).

### Changed

- **PCF workload** now installs Microsoft's `pcf` plugin (needs Node 20+, pac,
  .NET and Azure CLI — all already covered by the manifest's floors).
- Upstream baseline accepted (pcf added; model-apps 2.14.0, dataverse 1.16.1).
- doctor 0.5.2, conventions 0.3.0. Four plugins: alm, canvas-planner,
  conventions, doctor.

## [0.12.0] — 2026-10-12

### Removed

- **flow-builder retired** (`build-flow-spec`). Microsoft's power-automate
  plugin now builds, validates, surgically edits and debugs flows directly
  (build-flow, create-flow, edit_flow, debug-flow), and two skills competing for
  "build me a flow" hurt both. Already installed? `check-setup` and
  `setup-workstation` now spot it via the manifest's new `retired` list and
  offer to uninstall it from every runtime.

### Added

- **`flow-conventions`** (conventions 0.2.0) — the flow-builder gotchas log
  lives on as a consult-before-and-alongside skill, like
  dataverse-conventions: editing flows that already run, designer quirks,
  expressions, Parse JSON, Graph permissions, child-flow contracts, ALM,
  testing without the real system, anti-patterns. Applies whichever tool
  builds the flow. Its runtime/auth lessons were dropped — they already live
  in doctor and writing-skills.
- Toolchain manifest `retired` list (plugin, replacement, action).
- Eval scenario for flow-conventions (replaces build-flow-spec's).

### Changed

- Flows workload installs Microsoft's power-automate plugin only.
- doctor 0.5.1, conventions 0.2.0. README, landscape, CONTRIBUTING, SECURITY
  and CLAUDE.md examples updated.

## [0.11.0] — 2026-10-12

Setup proven on clean machines: Windows, macOS and Linux, both runtimes.

### Added

- **Copilot Studio harness agents** — the Copilot Studio workload now asks
  *standard, GitHub Copilot harness, or both* (default both). Harness installs
  `mcs-assistant` from `microsoft/copilot-studio-plugin`; standard keeps
  `copilot-studio` from `skills-for-copilot-studio`. Workloads can carry
  `variants` for follow-up questions like this.
- **`fresh-machine` workflow** — throwaway GitHub-hosted VMs (Windows, macOS,
  Ubuntu) run the published bootstrap, then
  `scripts/test/workstation-smoke.js` executes the whole manifest the way
  setup-workstation does: check, install / upgrade / repair with the
  manifest's own commands, refresh PATH, re-check against the floor, and
  install every marketplace and plugin into **both** Claude Code and Copilot
  CLI. Runs on doctor/manifest/installer changes and weekly. An optional job
  runs the real skill end to end when an `ANTHROPIC_API_KEY` secret exists.
- Manifest checks can carry `diagnose` entries (known failure signature →
  named repair, with `setEnv` applied in-session), per-OS
  `expectOutputMatches`, and items can declare `runtimes` /
  `marketplaceByRuntime` with a `runtimeNote`.

### Fixed — found by the clean-machine runs

- **winget prompted for source agreements** on first use and failed without a
  terminal; every winget command now accepts them.
- **PATH refresh could break the session** — replacing PATH dropped
  session-only entries, and blind appending overflowed Windows' 32,767-character
  limit, after which nothing resolved (not even `claude`/`copilot`). Refresh
  now merges and de-duplicates (refs one-liner + smoke).
- **Dataverse Python SDK on macOS** — Homebrew Python refuses `pip install`
  (PEP 668). Install is now user-scoped and uses Microsoft's full dv-connect
  package list (adds requests, pandas, msal, msal-extensions).
- **Dataverse plugin on Claude Code** — Microsoft's marketplace entry uses a
  shorthand git-subdir source that Claude Code can't clone without a GitHub
  SSH key; Claude Code now installs the same plugin from
  `claude-plugins-official`.
- **pac on macOS/Linux** — "You must install .NET to run this application"
  when .NET lives outside its default folder; diagnosed and repaired by
  setting `DOTNET_ROOT`.
- **Android Studio check** — `where studio64` could never pass on Windows (not
  on PATH); now checks the install location per OS.
- VS Code and Android Studio install via snap on Linux (were manual).

### Changed

- **CLAUDE.md constitution: "Dual-runtime, always."** Everything — skills,
  plugins, installer, manifest, docs, tests — serves GitHub Copilot CLI *and*
  Claude Code; divergence only as explicit data with a reason; proof required
  (fresh-machine green in both runtimes). writing-skills opens with the same
  founding rule.
- doctor 0.5.0, conventions 0.1.3.

## [0.10.1] — 2026-10-12

### Added

- **Upstream watch, wider net:**
  - `microsoft/copilot-studio-plugin` (`mcs-assistant`, the plugin for
    GitHub Copilot harness agents) joins the watched repos alongside
    skills-for-copilot-studio (standard agents).
  - `microsoft/cat-agent-skills` watched as a **gallery**: new submissions
    that touch our lanes are actionable, the rest informational.
  - **Package existence check** — every winget, Homebrew, npm, NuGet, PyPI and
    VS Code Marketplace ID plus every URL in the toolchain manifest, parsed
    from the install commands themselves, checked weekly (33 at baseline, all
    resolving). Latest versions are recorded and reported as informational.
  - **Version floor check** — if an upstream plugin we install states a
    higher Node/.NET/Python/JDK/pac floor than the manifest's `check.min`,
    it's flagged. New `pac x.y.z or higher` prerequisite signal.

### Fixed

The first run of the wider watch caught three real drifts:

- **Azure CLI on macOS** moved from a Homebrew formula to a cask —
  `brew install azure-cli` now fails; manifest uses `--cask`.
- **Node.js floor 22 → 24** — Microsoft's mobile-apps plugin now requires
  Node 24 LTS. The Windows LTS install already delivers 24; macOS/Linux
  commands, the installer fallback and docs updated.
- **pac floor 2.11.1** (previously none) — the Dataverse plugin's X++ skill
  requires it. pac also gains an `update` command
  (`dotnet tool update --global …`) so outdated installs upgrade in place;
  both doctor skills now prefer an item's `update` command.
- doctor 0.4.1.

## [0.10.0] — 2026-10-12

### Added

- **`setup-workstation`** (doctor) — the first thing a new user runs. Takes a
  machine from nothing to fully equipped for end-to-end Power Platform work:
  detects OS, admin rights and managed-device signals; asks which workloads
  you'll build (flows, canvas, model-driven, Pages, code apps, Copilot Studio,
  PCF, mobile, process mining, ALM); inventories what's there; shows **one
  plan for one approval**; installs user-scoped first, with admin-only items
  collected into a paste-ready `it-request.md`; signs you in; and counts a
  tool as installed only when its check passes. Ends with a readiness card
  and a "try this first" prompt per workload. Re-run to add a workload.
  Deliberately not named `setup` — power-automate already ships one.
- **Toolchain manifest** (`plugins/doctor/shared/toolchain-manifest.json`) —
  one versioned source of truth for every tool across four tiers (bootstrap,
  required, per-workload, recommended): the check that proves it works, the
  version floor, install commands per OS and runtime, admin scope, and which
  workloads need it. Read by both doctor skills and the installer. Verified
  2026-10-12: Node 22 LTS floor, .NET 10 SDK, Azure CLI, Python 3.12 with the
  Dataverse Python SDK, and Microsoft's newer plugins (`dataverse` in their
  marketplace, `process-intelligence`, `power-apps-mobile-extension`).
- **Upstream watch** (`.github/workflows/upstream-watch.yml` +
  `scripts/watch/upstream-watch.js`) — every Monday, fingerprints the four
  Microsoft repos we depend on (plugin lists, versions, MCP launchers, the
  runtime versions they require), diffs against `watch/upstream-snapshot.json`,
  and opens or comments on an `upstream-change` issue when something
  actionable moves. Also flags the manifest stale after 90 days without
  re-verification.
- Eval scenario for `setup-workstation` (9 total).

### Changed

- **doctor 0.4.0** — `check-setup` is now diagnose-and-repair only (outdated
  or shimmed tools, auth profiles and tenant switching, plugin drift and
  loading, MCP wiring). Anything *missing* is handed to setup-workstation
  rather than installed in place. Its eval prompt is now repair-shaped.
- **`scripts/install.js` is now a bootstrap** — checks Node and git, detects
  the agent runtimes, registers this marketplace and installs `doctor`, then
  hands over: "say *set up my workstation*". It no longer installs pac or
  Microsoft's marketplace (setup-workstation does). Reads version floors from
  the manifest, and explains the Claude Code "network source differs from the
  one declared" error when a stale `extraKnownMarketplaces` entry is present.
- **conventions 0.1.2** — writing-skills constraint 5 allows one
  machine-readable JSON companion beside `microsoft-refs.md`.
- README, PREREQUISITES, the Copilot setup guide and the Microsoft landscape
  doc updated for the two-step flow (bootstrap → set up my workstation) and the
  refreshed Microsoft inventory.

## [0.9.0] — 2026-09-09

### Added

- **New plugin: `alm` (0.1.0)** — Power Platform ALM, the long-planned
  conventions-adjacent domain (closes #14):
  - **`design-alm-process`** — ground the real estate first ("absence is a
    finding": work in the Default environment, unmanaged solutions in
    production, no dev environment), six-question interview, then environment
    strategy, solution segmentation/publisher, **the config boundary** table
    (environment variables, connection references, what must *not* travel),
    promotion path and named approvers → a written process document plus
    build-along HTML.
  - **`promote-solution`** — checkpointed execution: dependency pre-flight
    (🟢), managed export (🟢), rehearsal import with evidence-based
    verification (🟡), post-import config and a real end-to-end exercise (🟡),
    then **production as a 🔴 hard stop** with explicit in-the-moment approval
    and a rollback plan whose first step has been checked. Fixes go in dev,
    never downstream; `--force-overwrite` is never a way to clear an error.
  - Seeded gotchas including an import symptom→cause→fix table, and the honest
    line that "rollback" mostly isn't — say so *before* the import.
- Eval scenarios for both new skills (8 total).

### Notes

- Landscape re-verified before building: Power CAT has since shipped
  `powercat-architecture-advisor` (designs *what to build*); this plugin
  designs *how it ships*. Power Pages promotion remains fully covered by
  Microsoft and is handed off, not rebuilt.

## [0.8.0] — 2026-08-24

The two pre-release hardening features.

### Added

- **Trigger eval harness** (`evals/run-evals.js` + `scenarios.json`, closes
  #5): headless trigger evals in both runtimes with kill-on-verdict (~10s per
  scenario), verdicts PASS / COMPETITOR / NONE / TIMEOUT / ERROR, results in
  `last-run.json`. First full sweep: **6/6 PASS** in Copilot CLI — after the
  harness caught a real trigger miss on `writing-skills` (fixed via an
  information-assertion description) and a miscalibrated scenario. Deliberately
  not in CI: a human-run pre-release gate (see `evals/README.md`).
- **Rendered artifact layer** (closes #15): every major deliverable — build
  spec, edit spec, canvas/PCF plan, readiness card — now gets a self-contained
  **build-along HTML page** alongside the markdown: verdict-first status
  strip, tickable checkpoints persisted in localStorage, copy buttons on every
  expression, offline-safe (no CDN, opens from `file://` on locked-down
  machines). Canonical spec in each plugin's `shared/artifact-style.md`; a new
  lint rule keeps the copies byte-identical. Markdown remains the source of
  truth.

### Changed

- flow-builder 0.3.0, pcf-builder 0.2.0, canvas-planner 0.2.0, doctor 0.3.0
  (artifact rendering); conventions 0.1.1 (writing-skills trigger fix).

## [0.7.0] — 2026-07-25

### Added

- **New plugin: `conventions` (0.1.0)** — the judgement layer as a checklist,
  and the long-promised conventions plugin:
  - **`dataverse-conventions`** — living schema/ALM conventions with
    reasoning: `statecode`/`statuscode` over custom status columns; build
    inside the target solution with the org's established publisher;
    subcomponents + required dependencies with system tables as shell
    references; modal dialogs for focused tasks. Seeded from a
    privately-maintained checklist, client details redacted; grows via the
    apply-and-record loop.
  - **`writing-skills`** — the house authoring standard as a skill
    (closes #2): lint-enforced dual-runtime constraints, trigger-description
    craft, the redaction door policy, the new-skill process, and the review
    checklist.
- **CONTRIBUTING.md** — the gotcha fast path, redaction rules, and the lint
  gate for contributions.

## [0.6.0] — 2026-07-24

### Added

- **New plugin: `canvas-planner` (0.1.0)** — skill `plan-canvas-app`. Microsoft's
  canvas tooling generates apps well; what it can't do is decide whether canvas
  is the right shape, or warn that a query silently returns the first 500 of
  50,000 rows. This plugin makes those decisions and hands a decided plan to
  their tooling to build:
  - Shape gate (canvas vs model-driven / code app / Pages / nothing).
  - **Delegation and data strategy** — volumes per table, delegability verified
    *per connector* against Learn (never from memory, never carried between
    projects), delegable query design, bounded working sets where delegation
    isn't possible, and an explicit rule that raising the row limit is not a fix.
  - Screen inventory, navigation model, state, and conventions decided before
    generation.
  - Checkpoints at **production volumes** — plus startup timing on real devices
    and testing as a least-privileged user.
  - Seeded gotchas log (delegation, shape, performance), with unproven entries
    marked as such pending real engagement evidence.

## [0.5.0] — 2026-07-24

### Added

- **flow-builder 0.2.0 — edit mode.** The skill was build-first; editing a flow
  that already runs is a different risk profile and now has its own discipline:
  - Trigger description now fires on edit phrasing ("edit this flow", "change
    this flow", "modify a flow", "add a step to", "fix this flow", "extend
    this flow") as strongly as on build phrasing.
  - **Step 1b**: read the real definition before proposing any change (and
    stop if you can't see it — never edit an inferred flow); establish and
    record blast radius (is it live, who calls it, what it writes, in-flight
    runs, trigger-change risk); back up with a stated rollback plan; write the
    spec as a **diff** (unchanged / changed / added-removed) using the flow's
    existing action names; and shift checkpoint discipline to **regression** —
    prove the untouched paths still work, and prove rollback before you need it.
  - Four edit-specific gotchas: renames break `runAfter` and expression
    references; child-flow response-shape changes break callers silently; a
    flow is production until proven otherwise; the regression checkpoint is the
    one people skip.

## [0.4.0] — 2026-07-24

Managed-device release — everything here came from setting up on a real
locked-down corporate Cloud PC (doctor 0.2.0, flow-builder 0.1.8,
pcf-builder 0.1.4).

### Added

- **Auth ladder** across all three plugins: device code first (observable),
  **falling back to interactive when Conditional Access blocks it**, then to a
  policy-exemption request with the error code / correlation ID / timestamp IT
  needs. Enterprises commonly block device-code flow by policy and it cannot
  satisfy device-compliance rules — confirmed live: device code refused,
  interactive succeeded immediately.
- **Functional-not-present tool checks**: a `pac.cmd` shim can sit on PATH
  without the CLI package (managed Intune/MSI deployments), so `pac` resolves
  but every real command fails. Skills now verify pac *works* and offer
  `pac install latest` — user-scoped, **no admin required**, self-service even
  on a locked-down device.
- doctor: explicit managed-device guidance — distinguish what the user can
  self-serve (user-scoped installs) from what genuinely needs IT, and never
  let a UAC exit code 1602 read as user error.
- Two gotchas recording both failures.

## [0.3.1] — 2026-07-23

Transcript-analysis release — fixes from the line-by-line review of the first
real build session (flow-builder 0.1.7, pcf-builder 0.1.3, doctor 0.1.1).

### Added

- **Tenant-switch runbook** in flow-builder and doctor mechanics files: all
  three auth surfaces (Azure CLI token, pac profile, MCP tool-server process
  cache) in order, full host-app restart requirement (`/restart` is not
  enough), and evidence-based verification.
- Four gotchas from live failures: portal sign-in ≠ CLI auth; three auth
  surfaces must agree; MCP servers cache tokens at startup; a tenant switch
  isn't done until the environment list proves it.

### Changed

- Preflights: after any auth change, verify with evidence (re-list and compare
  against the *target* tenant) — never declare success from an exit code; warn
  about the full-restart requirement at the *start* of a tenant switch.
- build-flow-spec: specs are written into the user's working directory with
  the path stated — never into agent session-state folders (a live spec was
  buried in `.copilot\session-state\…`).

## [0.3.0] — 2026-07-23

First-session field feedback release — every change traces to a real friction
point from live use.

### Added

- **New plugin: `doctor` (0.1.0)** — skill `check-setup`: one conversational
  check-up for the whole Power Platform toolchain (core tools, auth profiles,
  agent runtimes, plugins across runtimes, MCP wiring). Diagnose-first,
  fix-with-consent, ends with a readiness card. Born from the finding that
  setup pain and tool sprawl are the biggest adoption blocker.
- **Learn MCP auto-wiring (experimental):** `flow-builder` and `pcf-builder`
  now ship a `.mcp.json` declaring the Microsoft Learn MCP server (remote,
  no-auth) so verification tooling provisions on install where the runtime
  supports plugin MCP configs. Skills keep the web-fetch fallback — nothing
  depends on the server being present.

### Changed

- **Connection card** (`flow-builder` 0.1.6, `pcf-builder` 0.1.2): preflights
  now lead by surfacing who you're connected as — user, tenant, environment,
  profile — unprompted, with profile hygiene (`pac auth name`/`select`/
  `delete`) offered when multiple cached profiles exist.
- **Device-code sign-in**: preflights prefer `pac auth create --deviceCode` in
  agent sessions (fully observable), and are forbidden from claiming
  unobservable side effects ("a browser has opened").
- Gotchas: two new entries — never claim unobserved side effects; users don't
  know who they're connected as until it bites.

## [0.2.1] — 2026-07-23

### Fixed

- **Skills now load their `shared/` reference files in every runtime.** Both
  SKILL.md files referenced `shared/x.md` with a bare path, which the agent
  resolved relative to the skill folder (`skills/<name>/shared/…`) — where the
  files don't exist — so `gotchas.md`, `preflight.md`, and `microsoft-refs.md`
  failed to load ("Path does not exist"). Now referenced as
  `${PLUGIN_ROOT}/shared/x.md`, the convention Microsoft's own dual-runtime
  skills use. Affects `flow-builder` (0.1.5) and `pcf-builder` (0.1.1). Caught
  live on the first Copilot desktop-app run.
- Lint now rejects any bare `shared/x.md` reference; a gotchas entry records the
  path-resolution rule.

## [0.2.0] — 2026-07-23

### Added

- **New plugin: `pcf-builder` (0.1.0)** — Power Apps Component Framework code
  components end to end. Skill `build-pcf-control`: PCF-vs-alternatives
  decision gate, manifest-first build plan, Microsoft Learn verification
  (including the premium-licensing trap), and checkpoints at the points PCF
  actually breaks (version bump, harness-vs-real-host, `pac pcf push` vs
  managed-solution ALM). Ships `shared/gotchas.md` (seeded with real PCF
  pain), `shared/microsoft-refs.md` (Learn MCP + pac MCP + pac pcf lifecycle),
  and `shared/preflight.md` (conversational toolchain/environment onboarding).
  Fills genuine white space — Microsoft's marketplaces don't cover PCF.
- Marketplace now lists two plugins; the repo is a methodology marketplace, not
  a single skill.

## [0.1.4] — 2026-07-23

### Changed

- **Preflight is now conversational onboarding, not a silent check.** The skill
  drives connection in natural language — the user says "connect me to Contoso"
  and the agent runs the auth; they never type a `pac` command. Gaps (missing
  tool, no auth, missing plugin) are surfaced plainly with an offered fix rather
  than failing silently. On a customer machine the agent offers before
  installing. Preferred mechanism is the pac CLI's built-in MCP server where
  available (natural-language tool calls), falling back to `pac` commands.
- SKILL.md Step 0 rewritten to match the natural-language, do-the-work posture.

## [0.1.3] — 2026-07-23

### Fixed

- **`build-flow-spec` now loads in GitHub Copilot CLI.** Its description was
  1054 chars; Copilot CLI enforces a 1024-char limit (Claude Code does not, so
  it only failed in one runtime). Rewritten to 993 chars, triggers preserved.

### Added

- Lint now enforces the 1024-char description limit, and a gotchas entry
  records the dual-runtime asymmetry. Caught in the wild during first Copilot
  CLI install on a customer VM.

## [0.1.2] — 2026-07-23

### Added

- **CI lint** (`scripts/lint/lint-skills.js` + `.github/workflows/lint.yml`):
  enforces name+description-only frontmatter, the 500-line skill cap, the
  Microsoft-mechanics quarantine (mechanics tokens only in
  `shared/microsoft-refs.md`), and manifest validity on every push/PR.
- **SECURITY.md** — threat model and safeguards for a public skill marketplace
  that acts on live tenants.
- **docs/copilot-setup.md** — step-by-step GitHub Copilot CLI setup and usage
  guide, version-stamped.
- `flow-builder` 0.1.2: `shared/microsoft-refs.md` now documents the pac CLI's
  built-in MCP server (Microsoft-sanctioned Claude Code bridge) with the
  vendor's own "local development and testing" framing quoted.

### Changed

- Installer pins a minimum GitHub Copilot CLI version (1.0.71) and warns below
  it, since plugin/marketplace subcommands only stabilised there.
- README: trademark/non-affiliation disclaimer, security section, setup-guide
  link, and a roadmap that names the 0.2 orchestrator direction.

### Fixed

- Removed a `FlowAgent` mechanics token that had leaked into the SKILL.md
  pointer text — caught by the new lint.

## [0.1.1] — 2026-07-23

### Added

- `PREREQUISITES.md` — living, human-facing prerequisites document with a
  who-handles-what split; updated over time like the gotchas log.
- `flow-builder` 0.1.1: `shared/preflight.md` — prerequisite checks the skill
  runs itself, wired in as Step 0 of `build-flow-spec`. The skill fixes what a
  terminal can fix and batches human-only steps into a single message.

## [0.1.0] — 2026-07-23

### Added

- Initial marketplace with one plugin: **flow-builder**.
- `flow-builder` plugin:
  - `build-flow-spec` skill — designer-ready Power Automate build specs with
    per-action detail, verified API touchpoints, testing checkpoints with risk
    tiers, and living-spec discipline.
  - `shared/gotchas.md` — accumulated failure log read before every spec.
  - `shared/microsoft-refs.md` — the single home for references to Microsoft
    plugin mechanics (Learn MCP server, FlowAgent, marketplace commands).
- `scripts/install.js` — one-command bootstrapper: detects Claude Code and
  GitHub Copilot CLI, installs `pac` if missing, registers both marketplaces
  (microsoft/power-platform-skills and this repo), installs plugins.
- `.claude/settings.json` with pre-approved commands (pac, git, npm, node).
