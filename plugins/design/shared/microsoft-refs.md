# Microsoft references

The **only** place in this plugin that names Microsoft plugin commands, MCP
servers, CLI commands, or file layouts. The skills state methodology; when it
needs mechanics, it points here. If Microsoft renames something, this file is
the only thing that changes.

**Agent design verified 2026-11-17; licensing sources verified 2026-12-21. The canvas sections went with plan-canvas-app (retired 0.24.0).**

---

## Licensing sources (power-platform-licensing)

Verified 2026-12-21. The facts themselves live in `licensing-facts.json`
beside this file; this section says where they come from and where to verify
what they don't cover.

**The licensing guides** — Microsoft's stable links, each resolving to the
current PDF. Microsoft Learn's licensing pages point to these as the complete
and current terms:

| Guide | Link |
|---|---|
| Power Platform Licensing Guide | `https://go.microsoft.com/fwlink/?linkid=2085130` |
| Copilot Studio Licensing Guide | `https://go.microsoft.com/fwlink/?linkid=2320995` |
| Dynamics 365 Licensing Guide | `https://go.microsoft.com/fwlink/?LinkId=866544` |

Each guide carries its edition month on the cover and a change-log appendix.
The guides are not the contract: the Product Terms and the customer's
agreement govern.

**Microsoft Learn pages that are verified sources** — facts are grounded in
these and re-checked weekly, like the guides. Learn serves any page as markdown
to a request with `Accept: text/markdown`, with its last-updated date:

- *Pay-as-you-go meters* (`/power-platform/admin/pay-as-you-go-meters`)
- *Pay-as-you-go: known issues and frequently asked questions* (`/power-platform/admin/pay-as-you-go-issues-faq`)
- *Licensing overview for Microsoft Power Platform* (`/power-platform/admin/pricing-billing-skus`)
- *Power Apps licensing FAQs* (`/power-platform/admin/powerapps-licensing-faq`)

**Microsoft Learn, to verify live what the facts don't cover** (search with the
Microsoft Learn MCP server):

- *Power Platform licensing FAQs* (`/power-platform/admin/powerapps-flow-licensing-faq`)
  and *Types of Power Automate licenses* (`/power-platform/admin/power-automate-licensing/types`).
- *List of all Premium tier connectors* and *List of all Standard tier
  connectors* (`/connectors/connector-reference/`) — the tier of each
  connector. Check per connector, on the day: tiers change.
- *Requests limits and allocations* (`/power-platform/admin/api-request-limits-allocations`).
- *Licensing for managed environments* (`/power-platform/admin/managed-environment-licensing`).
- *Dataverse storage capacity* (`/power-platform/admin/capacity-storage`).
- *Billing rates and management* for Copilot Credit rates per event (also in
  the Agent design section below).

**Prices in other currencies** — not in the guides. Microsoft's pricing pages
per product and market (linked from each guide's *Pricing* section).

**Inspecting a solution for licensing triggers** — the `dataverse` plugin's
solution and metadata skills, `pac solution unpack`, and the flow definition
from the `power-automate` plugin show which connectors, tables and component
types a solution uses.

## Agent design (agent-design)

Verified 2026-11-17 against Microsoft Learn. Rates and coverage change — check
the linked pages before quoting a figure to a client.

**Harness guidance:** *Harnesses in Copilot Studio* (`/microsoft-copilot-studio/harnesses-overview`)
and *Compare Copilot Studio agent harnesses* (`/microsoft-copilot-studio/guidance/choose-harness`).
Agents on the Microsoft Copilot harness have no child agents — skills for
in-agent capabilities, connected agents for separate ones
(*FAQ for agents powered by the Microsoft Copilot harness*).

**Who pays** (*Manage costs for agents powered by the Microsoft Copilot harness*, Power Platform admin):

| Feature | Covered by a Microsoft 365 Copilot licence? |
|---|---|
| Standard harness agents | Yes, in Microsoft 365 channels, for licensed authenticated users |
| Agent flows | Yes, when a standard harness agent calls them via *When an agent calls the flow* for a licensed user; otherwise billed (including autonomous runs). Test runs aren't billed |
| Workflows, prompts | Yes, inside a standard harness agent used by a licensed user |
| Microsoft Copilot harness agents | **No** — all creation and runtime billed |
| Computer use | No |

**Copilot Credit rates** (*Billing rates and management*, standard harness):

| Event | Credits |
|---|---|
| Classic answer | 1 |
| Generative answer | 2 |
| Agent action | 5 |
| Tenant graph grounding | 10 |
| Agent flow actions | 13 per 100 actions |
| AI tools — basic / standard / premium | 0.1 / 1.5 / 10 per 1,000 tokens |
| Reasoning models | feature rate **plus** premium per 1,000 tokens |

Estimator: the *Microsoft Copilot Studio agent usage estimator*
(`https://microsoft.github.io/copilot-studio-estimator/`).

**Hand-off tooling** (Microsoft):

| Need | Tool |
|---|---|
| Build the agent — map requirements to components, write the YAML, deploy and test | `copilot-studio-cli-plugin` marketplace (`microsoft/AgentHosting.Cli`), `msagent-assistant` plugin: **Copilot Studio Architect** agent, with the Copilot Studio CLI (`msagent`) underneath |
| Explain an existing agent; migrate one to the new agentic loop | Same plugin: **Copilot Studio Describer** agent; its `migrate` skill |
| Deploy, publish, pull | Same plugin's `deploy-agent`, `publish-agent`, `pull-agent` skills |
| Whole-solution architecture ("agent, app or site?") | Power CAT `powercat-architecture-advisor` |
