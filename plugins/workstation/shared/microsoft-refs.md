# Microsoft references — the workstation's command book

Together with its machine-readable companion `toolchain-manifest.json`, this is
the **only** place in this plugin that names Microsoft plugin commands, MCP
servers, or install mechanics. Both skills (setup-workstation and check-setup)
read them.

- **What to install and check** — every tool, version floor, install command per
  OS, admin requirement and workload mapping — lives in
  `toolchain-manifest.json`. Do not duplicate it here.
- **How to operate** — marketplace and plugin commands per runtime, PATH
  refresh, the auth ladder, tenant switching, MCP wiring — lives below.

**Verified 2026-11-28.**

---

## Marketplaces and plugins, per runtime

Inside a Claude Code or GitHub Copilot CLI session:

```
/plugin marketplace add <owner>/<repo>
/plugin install <plugin>@<marketplace>
```

Non-interactive (what the skills run):

```bash
claude  plugin marketplace add <owner>/<repo>
claude  plugin install <plugin>@<marketplace> --scope user
copilot plugin marketplace add <owner>/<repo>
copilot plugin install <plugin>@<marketplace>
```

Marketplaces used by the manifest:

| Marketplace name | Repo | Carries |
|---|---|---|
| `power-platform-skills` | `microsoft/power-platform-skills` | Microsoft's build plugins. Also lists `dataverse`, but Microsoft's own installer leaves it out by default so it isn't loaded twice — we install it from one marketplace per runtime (below) |
| `powercademy-skills` | `Powercademy/powercademy-skills` | Our methodology plugins |
| `copilot-studio-cli-plugin` | `microsoft/AgentHosting.Cli` | `msagent-assistant` — Copilot Studio authoring through the Copilot Studio CLI (`msagent`) |
| `claude-plugins-official` | `anthropics/claude-plugins-official` | Claude Code only. Source of `dataverse` for Claude Code — the same Microsoft plugin, listed with a full HTTPS URL. Microsoft's own entry uses a shorthand `git-subdir` source that Claude Code fails to clone without a GitHub SSH key |
| `awesome-copilot` | `github/awesome-copilot` | Copilot CLI only, **built in** — no `marketplace add` needed. Source of `dataverse` for Copilot CLI, as Microsoft's Dataverse-skills README directs |
| `power-cat-skills` | `microsoft/power-cat-skills` | Power CAT advisory plugins |

**Superseded Copilot Studio plugins** (manifest `superseded`): `copilot-studio`
(`microsoft/skills-for-copilot-studio`) and `mcs-assistant`
(`microsoft/copilot-studio-plugin`). `msagent-assistant` covers authoring,
testing, deployment and migration through the Copilot Studio CLI. Offer to
remove them; loaded together they compete for the same requests.

**winget, non-interactively:** the first winget call on a machine asks the user
to accept source agreements and fails without a terminal to answer it. Every
winget command in the manifest therefore carries
`--accept-source-agreements --accept-package-agreements` — keep them.

**Auto-update.** `marketplace add` doesn't turn it on in either runtime (only
for marketplaces the runtime ships with). The fields, which
`scripts/marketplace-auto-update.js` sets:

- *Claude Code* — `~/.claude/plugins/known_marketplaces.json`, `<name>.autoUpdate: true`
  (what Microsoft's installer sets; the `/plugin` → Marketplaces screen toggles the same).
- *Copilot CLI* — `~/.copilot/settings.json`, `extraKnownMarketplaces.<name>.autoUpdate: true`
  (`copilot help config` → `autoUpdate`). Updates apply when a session starts;
  the global `autoUpdate` setting defaults to off in CI.

List and compare: `claude plugin list` / `copilot plugin list` — flag version
drift between runtimes.

**Re-pointing a marketplace to a new slug** (e.g. after a repo transfer):

- *Copilot CLI* stores registrations in its own data store: `copilot plugin
  marketplace remove <name> --force` (uninstalls its plugins), re-add on the new
  slug, reinstall.
- *Claude Code* has **two** records: the registration (`known_marketplaces.json`)
  **and a declaration in `~/.claude/settings.json` under
  `extraKnownMarketplaces.<name>.source`**. Update the declaration first —
  otherwise every add fails with *"its network source differs from the one
  declared for it in settings"* — then `claude plugin marketplace add
  <owner>/<repo>`. Installed plugins survive. Back up settings.json before
  editing it. The Copilot desktop app manages plugins in
**Settings → Plugins** (add a marketplace via the Install dropdown).

**New plugins and MCP servers load only after the agent restarts.**

## PATH refresh after an install

A fresh install isn't on the current session's PATH. On Windows, refresh
in-session before concluding an install failed:

```powershell
$env:Path = (($env:Path -split ';') + ([Environment]::GetEnvironmentVariable('Path','Machine') -split ';') + ([Environment]::GetEnvironmentVariable('Path','User') -split ';') | Where-Object { $_ } | Select-Object -Unique) -join ';'
```

This *merges* rather than replaces: replacing drops session-only entries (such
as the folder the agent runtime itself was launched from), and blindly
appending can push PATH past Windows' 32,767-character limit, after which
nothing on PATH resolves.

Then re-run the item's check. Only if it still fails, ask the user to open a new
terminal.

## Managed devices

- Machine-wide installers (manifest `scope: admin`) fail at UAC with exit code
  **1602** for a standard user — collect them into an IT request rather than
  retrying.
- Self-service despite lockdown: `pac install latest`, `dotnet tool install`,
  npm globals when `npm config get prefix` is under the user profile, per-user
  Python and VS Code.
- Endpoints the toolchain must reach (for IT allowlists): `api.nuget.org`,
  `registry.npmjs.org`, `pypi.org` + `files.pythonhosted.org`, `github.com` +
  `raw.githubusercontent.com`, `learn.microsoft.com`,
  `login.microsoftonline.com`.

## Identity & auth

```bash
pac auth who                                   # active profile: user, tenant, environment
pac auth list                                  # every cached profile (index, name, user, env)
pac auth select --index <n>                    # switch active profile
pac auth name --index <n> --name "<Customer>"  # label a profile (30 chars max)
pac auth delete --index <n>                    # remove one stale profile
pac auth clear                                 # remove ALL profiles (confirm with user first)
az account show                                # Azure CLI identity
az login --allow-no-subscriptions              # interactive — preferred on managed tenants
pac env who                                    # the environment pac points at — must be the user's own
pac env select --environment <env-url>         # point it at the right one
```

**Copilot Studio CLI** (`msagent`, preview — `msagent auth login` is switched
off in current versions):

```bash
msagent auth create --name Dev          # sign in and save the profile as "Dev"
msagent env list                        # environments and their IDs
msagent env select <environment-id>     # the user's own environment
msagent auth who                        # who, and which environment
```

**Power Automate connection sign-in** (`power-automate` plugin, verified
2026-12-28 against 3.2.15). FlowAgent keeps its own sign-in for connections,
separate from `az login`:

1. **Check** with its `list_accounts` tool; it never opens a browser.
   `effectiveConnectivityIdentity: null` with `accounts: []` means nothing is
   saved. `whoami` passing doesn't prove this sign-in.
2. **Sign in:** tell the user a Microsoft window is about to open and for which
   account (`nextSignIn`), get their go-ahead, then call `list_connections`.
   It waits for that window with no time limit and no message, so never call
   it unannounced.
3. **Confirm** with `list_accounts` again.

**VS Code.** The Copilot Studio extension signs in from its side-bar panel. The
Claude Code extension signs in from its panel (Spark icon in the editor
toolbar). GitHub Copilot is built into VS Code: hover the Copilot icon in the
status bar → *Use AI Features* → sign in, and set the chat's agent picker to
*Agent*.

**Auth ladder — enterprises frequently block rung 1:**

| Rung | Command | When |
|---|---|---|
| 1 | `pac auth create --environment <env> --deviceCode` | Default — observable |
| 2 | `pac auth create --environment <env>` | Rung 1 refused by Conditional Access (*"sign-in was successful but does not meet the criteria"*). Interactive carries device-compliance state on an Entra-joined machine |
| 3 | — | Both blocked → policy exemption request. Capture error code + correlation ID + timestamp from *More details* |

**Tenant-switch runbook** (all three auth surfaces, in order):

```bash
az logout
az login --tenant <tenant-id> --allow-no-subscriptions
pac auth create --environment <env>
pac auth select --index <new-profile-index>
```

Then a **full host-app quit and relaunch** — MCP tool servers cache their token
at process start; `/restart` resets only the conversation. Done means: fresh
environment list matches the *target* tenant. Portal sign-ins in a browser
change nothing locally.

## MCP wiring

**Microsoft Learn MCP server** — remote, streamable HTTP, no auth:
`https://learn.microsoft.com/api/mcp`. A plain browser-style fetch returns
**405 — that means alive**. The real check is whether the runtime lists it as
connected. Already bundled by several plugins (see the manifest's
`bundledIn`) — don't register a duplicate.

**Playwright MCP** — bundled by `model-apps` and `power-pages`. Standalone
registration and browser install commands are in the manifest.

**Dataverse MCP server** — verified 2026-11-28 against Microsoft Learn
(*Connect to Dataverse with Model Context Protocol*; *…with GitHub Copilot in
Visual Studio Code and Copilot CLI*; *…in non-Microsoft clients*). One server,
a different connection per runtime:

| | Copilot CLI | Claude Code |
|---|---|---|
| Connects | Straight to `<env-url>/api/mcp` | Through Microsoft's local proxy, `@microsoft/dataverse` (Node 18+) |
| Why | Copilot is a Microsoft client the environment can allow | The remote endpoint needs a custom Entra app for non-Microsoft clients |
| Client to allow in the environment | **Microsoft GitHub Copilot** | **Dataverse CLI** (plus tenant consent, below) |

The `dataverse` plugin's own setup skill can register it too (as
`dataverse-<org>`); either is fine — one working server is the goal, proven by
listing tables. A preview endpoint (`/api/mcp_preview`) exists; use the GA one.

**Copilot Studio MCP server** — `@microsoft/copilot-studio-mcp` (npm), a local
stdio server for sign-in, environment selection, connector setup and
cloud-hosted authoring tools. Asks for sign-in on first use.

**pac CLI built-in MCP server — don't install it** (manifest `avoid`). Its tool
names break requests to Claude models (`microsoft/powerplatform-build-tools`
issue 1483), and the agent runs `pac` directly in the terminal anyway. Remove
it where found: `claude mcp remove pac-cli --scope user` / `copilot mcp remove
pac-cli`.

**Registering MCP servers non-interactively.** Both runtimes have a CLI:
`claude mcp add --scope user <name> …` and `copilot mcp add <name> …`
(`--transport http <url>` for remote servers, `-- <command> <args>` for local
ones). Check with `claude mcp list` / `copilot mcp list`.

**MCP scope (Claude Code).** `claude mcp add` without a scope registers the
server for the current folder only. Use `--scope user` (the manifest's commands
do) so the server is there in every project. Copilot CLI's MCP servers live in
the user-level `~/.copilot/mcp-config.json`; the GitHub Copilot app lists them
under *Customize* — add any it's missing there. Servers bundled by plugins are
machine-wide in both runtimes.

## Admin prerequisites (raise only when one is blocking)

Things a learner can't switch on themselves. Write them into `admin-request.md`
only for the runtime they use and only when one is actually in the way.

| Symptom | Who | What to switch on |
|---|---|---|
| Dataverse MCP refuses to connect, or says the client isn't allowed | Power Platform admin | Admin center → Manage → Environments → *env* → Settings → Product → Features → **Dataverse Model Context Protocol**: *Allow MCP clients…* on; then **Advanced Settings** → enable the client for the route: **Microsoft GitHub Copilot** (Copilot) or **Dataverse CLI** (Claude Code; if missing, add app ID `0c412cc3-0dd6-449b-987f-05b053db9457`). Only the Copilot Studio client is allowed out of the box |
| Claude Code: Dataverse sign-in asks for admin approval / consent error | Tenant admin | Admin consent for Microsoft's Dataverse CLI app, once per tenant: `https://login.microsoftonline.com/{tenant-id}/adminconsent` |
| Copilot CLI says it's disabled, or MCP servers won't load | GitHub org/enterprise admin | Copilot policies: **Copilot CLI** enabled (enterprise: AI controls → Copilot → Configure features & clients → Clients, then the org policy too) and **MCP servers in Copilot** enabled (enterprise: AI controls → MCP). The Copilot app policy is separate and on by default |
| Can't create tables, apps or flows | Power Platform admin | **System Customizer** or higher in the user's own environment (Environment Maker can't create Dataverse tables) |
| Flows using Dataverse, Approvals and Office 365 Outlook are blocked | Power Platform admin | Data policy keeping those connectors in the same group for the environment |
| Installs fail on a locked-down machine | IT | The IT request (`it-request.md`) |

Microsoft Learn: *Configure and manage the Dataverse MCP server for an
environment*; GitHub Docs: *Administer Copilot CLI*, *Configure MCP server access*.

## Azure DevOps MCP server (integration — ask first)

Verified 2026-11-17 against Microsoft Learn (*Enable AI assistance with Azure
DevOps MCP Server*; *Set up the remote Azure DevOps MCP Server*) and the
`microsoft/azure-devops-mcp` getting-started guide.

| | Copilot CLI | Claude Code |
|---|---|---|
| Server | **Remote** (Microsoft-hosted, recommended) | **Local** (`@azure-devops/mcp`, Node 20+) |
| Why | Copilot CLI is a supported remote client | Remote needs a custom Entra app registration with admin consent |
| Add | `copilot mcp add --transport http azure-devops https://mcp.dev.azure.com/{organization}` | `claude mcp add --scope user --transport stdio azure-devops -- npx -y @azure-devops/mcp {organization}` |
| Sign-in | Microsoft Entra, prompted on first use | Interactive browser sign-in on first use |

- `{organization}` is the organisation **name** (`contoso`), not the URL.
- The remote server needs an organisation backed by Microsoft Entra; a
  standalone Microsoft-account organisation uses the local server in both
  runtimes (Copilot CLI: add it as a stdio server running the same `npx`
  command).
- Least privilege: the remote server accepts an `X-MCP-Readonly: true` header
  and `X-MCP-Toolsets` (e.g. `core,wit,repos`) to narrow what the agent can
  touch; the local server takes `-d core work work-items` to limit domains.
- Check it works: ask *"list the projects in my Azure DevOps organisation"*.
