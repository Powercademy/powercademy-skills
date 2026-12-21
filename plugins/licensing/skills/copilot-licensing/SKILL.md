---
name: copilot-licensing
description: >
  Answer what Microsoft's Copilot products and agents cost and who pays - Microsoft Copilot (formerly Microsoft 365 Copilot) licences, Copilot Chat, Copilot Studio agents and Copilot Credits - from Microsoft's current licensing guides and Microsoft Learn, with a source for every statement. Works out which users a Copilot licence already covers, what an agent consumes per conversation by harness, channel and feature, and which way of buying credits fits. Never from memory: rates and names change monthly. Trigger on "how is Copilot Studio licensed", "Copilot Credits", "what will this agent cost to run", "who pays for the agent", "do users need a Copilot licence", "is this covered by Microsoft 365 Copilot", "credit pack or pay-as-you-go", "pre-purchase plan", "Copilot Chat licensing", "Cowork cost", "credits per conversation", "how many credits will it use", "why is my agent so expensive", "agent hit its usage limit". If a decision turns on what a Copilot product or agent costs, trigger. When in doubt, trigger.
---

# Copilot licensing

What an agent costs depends on four things that are easy to get wrong: who
uses it, where they use it, which harness it's built on, and what it does on
each turn. The same agent can be free for one group of users and billed per
action for another. This skill answers from facts verified against Microsoft's
licensing guides and Microsoft Learn, re-checked every week, and says where
each statement comes from.

Sources and where to verify what the facts don't cover are in
`${PLUGIN_ROOT}/shared/microsoft-refs.md` (*Copilot sources*).

---

## The rules

- **State only what you can source.** From
  `${PLUGIN_ROOT}/shared/licensing-facts.json`, or verified live in this
  conversation. If you can't source it, say so.
- **Cite it** — the guide and edition, or the Learn page and its date.
- **Use Microsoft's current names, and say the old one once.** Microsoft
  renames these products often; the facts record the renames. A client who
  says "Microsoft 365 Copilot" and a guide that says "Microsoft Copilot" mean
  the same licence.
- **An estimate is a range, never a quote.** Microsoft's own figures for
  credit consumption are planning estimates. Say so, and say what would move
  the number.
- **The guide is not the contract.** The Product Terms and the customer's
  agreement govern; their licensing partner or Microsoft account team
  confirms.

## Before you answer: are the facts current?

```
node ${PLUGIN_ROOT}/scripts/licensing-freshness.js
```

- **current** — answer from the facts.
- **NEWER** — Microsoft has changed that source. Say so, and verify each claim
  from *that source* live before stating it.
- **unknown** — answer from the facts, with the date they were last verified.

## Answering

1. **Find the facts** — topics *Microsoft Copilot*, *Copilot Credits* and
   *Copilot Studio* in the facts file. Read `coverage`: it says what isn't
   captured (the per-user price of the Copilot licence is one — it is on
   Microsoft's pricing page, not in the guides).
2. **Answer the question asked**, then the sources.
3. **Not in the facts?** Verify live on Microsoft Learn, label it *verified
   live today*, or say you can't confirm it.

## Working out what an agent will cost

Ask these in order. Each one can make the answer "nothing extra".

| Ask | Why it decides the cost |
|---|---|
| **Who uses it?** How many have a Microsoft Copilot licence, how many don't, how many are external? | Licensed users running the agent under their own identity in Microsoft's channels are covered for most standard-harness activity. Everyone else consumes credits |
| **Where?** Copilot Chat, Teams, SharePoint — or a website, a custom channel, autonomous triggers? | The licence inclusion applies in Microsoft's channels only. Autonomous and scheduled runs have no licensed user behind them |
| **Which harness?** Standard, Microsoft Copilot, or Customer conversation | They bill differently: the standard harness by feature rates after publishing; the Microsoft Copilot harness from the first prompt of building, by tokens, tools and the harness; customer conversations by complexity and voice or text |
| **What does a typical turn do?** Classic or generative answers, actions, tenant grounding, agent flows, AI tools, voice minutes | Standard-harness rates are per feature; one turn often uses several |
| **Which model?** A reasoning model, or a standard one | A reasoning model adds a per-token charge on top of the feature rate, and one response can run to thousands of tokens |
| **Anything never included?** Computer use, Work IQ APIs, Cowork, Code, Autopilot, hosting apps | These consume credits whatever licence the user holds |

Then:

1. **Credits per conversation** — the mix of events on a typical run, each at
   its rate from the facts.
2. **Credits per month** — per conversation × conversations × the share of
   users who are *not* covered.
3. **Money** — at the pay-as-you-go rate, and against a pack, with the edition
   of each price. Show the arithmetic so the user can change the inputs.
4. **How to buy** — pay-as-you-go, packs, a pre-purchase plan or a wider
   commitment: say which fits the usage pattern (steady, spiky, unknown) and
   what happens to unused credits and to usage above capacity.
5. **What stops it running** — capacity enforcement and where pay-as-you-go
   prevents a block.

Point to Microsoft's estimators (in the references) for a second opinion on
the number; they are planning tools, not quotes.

Write the result to `copilot-cost-estimate.md` in the working directory:
the assumptions, the per-conversation breakdown, the monthly range, the
buying recommendation, every source, and what couldn't be confirmed.

## Calibration

**"Do our users need a Copilot licence to use this agent?"** → who, where, which harness; the inclusion facts; what still consumes credits.

**"What will this agent cost a month?"** → the table, then the estimate file. Ask for volumes rather than guess them.

**"Pack or pay-as-you-go?"** → the prices with their edition, what's rising and when, the rollover and enforcement rules, then a recommendation for their usage pattern.

**"How much is Microsoft 365 Copilot per user?"** → the facts don't hold that price. Say what the licence includes and requires, and point to Microsoft's pricing page for the figure.

**Designing the agent, not pricing it** → that's `agent-design`; come back here for the cost step.

**Power Apps, Power Automate, Power Pages or Dynamics 365 licences** → `power-platform-licensing`.
