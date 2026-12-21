# Microsoft references

The **only** place in this plugin that names Microsoft plugin commands, MCP
servers, CLI commands, or file layouts. The skills state methodology; when it
needs mechanics, it points here. If Microsoft renames something, this file is
the only thing that changes.

**Agent design verified 2026-11-17. Licensing sources, and what an agent costs, moved to the licensing plugin (0.25.0); the canvas sections went with plan-canvas-app (retired 0.24.0).**

---

## Agent design (agent-design)

Verified 2026-11-17 against Microsoft Learn.

**Harness guidance:** *Harnesses in Copilot Studio* (`/microsoft-copilot-studio/harnesses-overview`)
and *Compare Copilot Studio agent harnesses* (`/microsoft-copilot-studio/guidance/choose-harness`).
Agents on the Microsoft Copilot harness have no child agents — skills for
in-agent capabilities, connected agents for separate ones
(*FAQ for agents powered by the Microsoft Copilot harness*).

**Who pays, and credit rates** — not kept here. The `copilot-licensing` skill
(licensing plugin) answers both from facts verified against Microsoft's
Copilot Credits Guide and Microsoft Learn each week.

**Hand-off tooling** (Microsoft):

| Need | Tool |
|---|---|
| Build the agent — map requirements to components, write the YAML, deploy and test | `copilot-studio-cli-plugin` marketplace (`microsoft/AgentHosting.Cli`), `msagent-assistant` plugin: **Copilot Studio Architect** agent, with the Copilot Studio CLI (`msagent`) underneath |
| Explain an existing agent; migrate one to the new agentic loop | Same plugin: **Copilot Studio Describer** agent; its `migrate` skill |
| Deploy, publish, pull | Same plugin's `deploy-agent`, `publish-agent`, `pull-agent` skills |
| Whole-solution architecture ("agent, app or site?") | Power CAT `powercat-architecture-advisor` |
