# Microsoft references — licensing

The **only** place in this plugin that names Microsoft's licensing documents,
pages and tools. The skills state how to answer; this file says where the
answers come from. The facts themselves live beside it in
`licensing-facts.json`, each with the source it is grounded in.

**Verified 2026-12-21.**

---

## How the sources are kept honest

Every source below that is marked *verified source* is listed in
`licensing-facts.json` and re-checked weekly by the marketplace's licensing
watch: fetched, fingerprinted, and every fact drawn from it re-verified. Run
`node <plugin>/scripts/licensing-freshness.js` to see whether any has changed
since.

- **Guides** are PDFs behind Microsoft's stable links. Each carries its edition
  month on the cover and a change-log appendix. They hold the terms and the US
  list prices. They are not the contract: the Product Terms and the customer's
  agreement govern.
- **Microsoft Learn pages** hold how it works in practice. Learn serves any
  page as markdown to a request with `Accept: text/markdown`, with its
  last-updated date.

## Licensing sources (power-platform-licensing)

**Guides — verified sources**

| Guide | Link |
|---|---|
| Power Platform Licensing Guide | `https://go.microsoft.com/fwlink/?linkid=2085130` |
| Dynamics 365 Licensing Guide | `https://go.microsoft.com/fwlink/?LinkId=866544` |

**Microsoft Learn — verified sources**

- *Pay-as-you-go meters* (`/power-platform/admin/pay-as-you-go-meters`)
- *Pay-as-you-go: known issues and frequently asked questions* (`/power-platform/admin/pay-as-you-go-issues-faq`)
- *Licensing overview for Microsoft Power Platform* (`/power-platform/admin/pricing-billing-skus`)
- *Power Apps licensing FAQs* (`/power-platform/admin/powerapps-licensing-faq`)

**Microsoft Learn — verify live** (search with the Microsoft Learn MCP server)

- *List of all Premium tier connectors* and *List of all Standard tier
  connectors* (`/connectors/connector-reference/`) — the tier of each
  connector. Check per connector, on the day: tiers change.
- *Power Platform licensing FAQs* (`/power-platform/admin/powerapps-flow-licensing-faq`)
  and *Types of Power Automate licenses* (`/power-platform/admin/power-automate-licensing/types`).
- *Requests limits and allocations* (`/power-platform/admin/api-request-limits-allocations`).
- *Licensing for managed environments* (`/power-platform/admin/managed-environment-licensing`).
- *Dataverse storage capacity* (`/power-platform/admin/capacity-storage`).

**Inspecting a solution for licensing triggers** — the `dataverse` plugin's
solution and metadata skills, `pac solution unpack`, and the flow definition
from the `power-automate` plugin show which connectors, tables and component
types a solution uses.

## Copilot sources (copilot-licensing)

**Guides — verified sources**

| Guide | Link |
|---|---|
| Copilot Credits Guide | `https://go.microsoft.com/fwlink/?linkid=2368800` |
| Copilot Studio Licensing Guide | `https://go.microsoft.com/fwlink/?linkid=2320995` |

The Credits Guide covers every product that consumes Copilot Credits. Many of
its consumption estimates are in diagrams, which the facts can't capture —
open the guide for those.

**Microsoft Learn — verified sources**

- *Billing rates and management* (`/microsoft-copilot-studio/requirements-messages-management`)
  — the standard harness's credit rates per feature, reasoning-model billing,
  voice rates, overage enforcement.
- *Licensing for agents powered by the standard harness* (`/microsoft-copilot-studio/billing-licensing`)
  — how to get access, and what a Microsoft Copilot licence covers.
- *Overview of usage-based billing* (`/microsoft-copilot-studio/agents-experience/billing-credit-overview`)
  — how billing differs across the three harnesses.
- *Microsoft Copilot overview* (`/copilot/plan/copilot-overview`) — Copilot
  Chat (Basic), Microsoft 365 Copilot (Basic) and (Premium) compared.
- *License options for Microsoft Copilot* (`/copilot/plan/copilot-license-options`).
- *Usage-based billing and cost management for Copilot Credits* (`/copilot/plan/usage-based-billing-overview-copilot-credits`).

**Microsoft Learn — verify live**

- The eligible prerequisite plans for the Copilot licence (a tabbed table on
  *License options for Microsoft Copilot*) and the *Microsoft Copilot service
  description*.
- *Manage Copilot Credits and capacity for Copilot Studio* (`/power-platform/admin/manage-copilot-studio-copilot-credits-capacity`)
  and *Manage costs for agents powered by the Microsoft Copilot harness*
  (`/power-platform/admin/manage-usage-microsoft-copilot-harness`).
- *Licensing and Copilot Credits* in the AI Builder documentation
  (`/ai-builder/message-management`) for prompt and AI tool consumption.

**Prices not in any guide** — the per-user price of the Microsoft Copilot
licence, and prices in other currencies: Microsoft's pricing pages
(`https://www.microsoft.com/copilot`, and each guide's *Pricing* section).

**Estimators** (planning tools, not quotes) — the *Microsoft Copilot Studio
agent usage estimator* (`https://microsoft.github.io/copilot-studio-estimator/`)
for agents, and the *Copilot Credit Estimator* linked from the Credits Guide
for Cowork and the Microsoft Copilot harness.

**Names that changed** — Microsoft 365 Copilot became Microsoft Copilot
(August 2026); Microsoft 365 Copilot Chat became Microsoft Copilot Chat; the
GitHub Copilot harness became the Microsoft Copilot harness (November 2026);
Copilot Studio *messages* became *Copilot Credits* (September 2025). Learn
pages still use the older names in places.
