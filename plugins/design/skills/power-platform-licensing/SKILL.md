---
name: power-platform-licensing
description: >
  Answer Power Platform, Copilot Studio and Dynamics 365 licensing questions from Microsoft's current licensing guides and Microsoft Learn, with a source for every statement - which licence a design needs, what it lists at, and what a solution will trigger. Never from memory: licensing changes monthly, and a wrong answer reaches a client's budget. Checks its sources haven't changed since its facts were verified, cites each one, gives prices as dated US list prices, and says what it could not verify. Trigger on "what licence do I need", "does this make my app premium", "how much does Power Apps cost", "per user or per app", "do my users need a licence", "premium connector", "Dataverse capacity", "Copilot Credits", "how is Copilot Studio licensed", "Power Pages pricing", "unattended RPA licence", "does Dynamics 365 include Power Apps", "licensing for this solution", "managed environment licensing". If a design or estimate turns on what must be licensed, trigger. When in doubt, trigger.
---

# Power Platform licensing

Licensing decides whether a design is affordable, and it changes every month.
An answer from memory is a guess with a client's budget attached. This skill
answers from a facts file that is verified against Microsoft's licensing guides
and Microsoft Learn's licensing pages, and re-checked every week, and it tells the user where each statement comes
from and how old it is.

Where the guides, pricing pages and connector lists live is in
`${PLUGIN_ROOT}/shared/microsoft-refs.md` (*Licensing sources*).

---

## The rules

- **State only what you can source.** A licensing statement comes from
  `${PLUGIN_ROOT}/shared/licensing-facts.json`, or from something you verified
  live in this conversation (Microsoft Learn, or the guide itself). Nothing
  else. If you can't source it, say so — "I can't confirm that" is a complete,
  useful answer.
- **Cite it.** Each fact has its source and where in it: *(Power Platform
  Licensing Guide, December 2026 — Managed Environments)* or *(Microsoft
  Learn, Pay-as-you-go meters, updated 15 October 2026)*. For something
  verified live, give the page.
- **The guides and Learn do different jobs.** The guides hold the terms and
  the list prices. Learn holds how it works in practice: how a meter counts,
  what makes an app premium, enforcement dates, who can still buy what. A good
  answer usually needs both. If they disagree, say so and quote both.
- **The guide is not the contract.** Microsoft's own guides say the Product
  Terms and the customer's agreement govern. Say once, in any answer a client
  will act on, that their licensing partner or Microsoft account team
  confirms it.
- **Don't soften a requirement to make a design fit.** If the design needs
  premium licences for every user, say so and say what would change it.

## Before you answer: are the facts current?

```
node ${PLUGIN_ROOT}/scripts/licensing-freshness.js
```

One quick request per source; no guide is downloaded.

- **current** — answer from the facts file.
- **NEWER** — Microsoft has changed that source since the facts were verified
  against it. Say so, then verify each claim you're about to make from *that
  source* live before stating it. Facts from sources still marked current
  stand.
- **unknown** — couldn't reach Microsoft. Answer from the facts, giving the
  date they were last verified.

## Answering a question

1. **Find the facts** by topic in the facts file. Read each fact's `claim` —
   and the file's `coverage`, which says what has *not* been captured for each
   source. A question that lands in a gap (most tick-mark tables; most of
   Dynamics 365; a connector's tier) goes to step 3. A fact marked `manual`
   was read by a person from a table that can't be re-checked automatically:
   use it, and say it is worth confirming in the guide.
2. **Answer in the user's terms**, then the sources. Lead with what they need
   to buy or decide, not with the licence catalogue.
3. **Not in the facts?** Verify it live — search Microsoft Learn first (it is
   where the practical answers are), or open the guide — and label it: *verified live today* rather than *from the verified
   facts*. If it's worth keeping, tell the user it can be added to the facts
   file (in the marketplace repo; installed copies are overwritten on update).

### Prices

Prices in the facts are **Microsoft's US dollar list prices in the named
edition** — per month, billed annually where the guide says so — before any
discount, agreement or reseller pricing. Always give the edition with a price.
Other currencies aren't in the guides: point to Microsoft's pricing page for
the user's market, and don't convert.

A price with a dated change attached (the facts say so in the claim) gets both
numbers and the date.

## Working out what a solution needs

Start from what the solution *does*, not from a licence list. For each
question, find the answer in the solution itself (Microsoft's tooling can
inspect it; so can the unpacked source), then the matching facts:

| Ask of the solution | Why it matters |
|---|---|
| Who uses it, and how many — makers, internal users, external users, anonymous visitors? | Per-user, per-app, capacity packs and external-user rules all turn on this |
| Does anything use a premium or custom connector, or an on-premises gateway? | It makes the app or flow premium for everyone who runs it. Check each connector's tier on Microsoft Learn — tiers change |
| Does it use Dataverse — and is it a model-driven app? | Premium by default; capacity is pooled across the tenant |
| Do flows run inside an app's context, or stand alone? | In-context flows ride on the app's licence; a standalone flow needs its own |
| Any desktop flows — attended or unattended? Where do the bots run? | Unattended needs a bot licence per environment, and what the bot touches is licensed separately |
| A Power Pages site? Authenticated or anonymous, how many a month? | Capacity packs by tier, assigned to an environment |
| Agents or AI features? Which harness, which channel, who triggers them? | Copilot Credits: pay-as-you-go, packs or pre-purchase — see `agent-design` for the design side |
| Is the environment managed, or will it be? | Use rights bundled with other licences stop counting |
| Are users already licensed for Dynamics 365 or Microsoft 365? | Bundled rights are limited to that application's context |
| Could one account or service be fronting for many people? | Multiplexing never reduces the licences needed |

Write the result to `licensing-summary.md` in the working directory:

- **What's needed** — one row per trigger: what in the solution causes it, the
  licence or capacity it needs, the list price if known (with edition), the
  source.
- **Assumptions** — user counts, environments, anything the user told you
  rather than something you saw.
- **Not verified** — every line you couldn't source, stated plainly.
- **Ask your licensing partner** — the questions that depend on the customer's
  agreement.

## Calibration

**"Does adding this connector make my app premium?"** → check the connector's tier on Learn today, then the premium-connector fact; say who needs what.

**"How much is Power Apps Premium?"** → freshness check, the price fact with its edition, the volume price if relevant, and the list-price caveat. Three sentences.

**"What do we need to license this solution?"** → the table above, then `licensing-summary.md`.

**A question the facts don't cover** → verify live, label it, or say you can't confirm it.

**The facts and something you remember disagree** → the facts win, unless you verify otherwise live.
