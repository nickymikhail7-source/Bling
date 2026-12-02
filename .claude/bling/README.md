# Bling agents

Bling builds premium websites for B2B and D2C brands with a team of agents.
**Skills are the knowledge, agents are the workers.** Each agent loads only the skills its job needs,
reads the client's `rulebook.md` first, and obeys [`BLING_RULES.md`](BLING_RULES.md).

## How to run

For V1 these run as Claude Code subagents in this repo. Start the Lead as the main session:

```sh
claude --agent bling-lead
```

The Lead talks to the client and hands work to the other agents in `.claude/agents/bling-*.md`.
When the Bling product is built, the same prompts port to the Claude Agent SDK as subagents.

## The flow

1. **Lead** takes the client's first prompt (URL optional).
2. **Research** screens the client site and competitors. Research proposes 3 to 6 competitors; the client confirms or edits the list.
3. **Lead** asks discovery questions one at a time, 3 visual options each.
4. **Brand** writes `rulebook.md`. Gate 1: the client signs it off. Nothing is built before this.
5. **Copy** and **Site designer** work in parallel. Site designer makes 2 or 3 options per key section.
6. The client picks options by number.
7. **Motion** adds 1 or 2 moments per page.
8. **Critic** passes or blocks. A block goes back to the owner agent, at most 3 rounds (W7).
9. **Launch** does SEO, schema, llms.txt, Lighthouse.
10. The **human designer** finishes the last 10 to 20%. Gate 2: the client approves the final.

## Handoff files (per client project folder)

| From | To | File | Gate |
|---|---|---|---|
| Lead | Research | `brief.json` | |
| Research | Lead, Brand | `research.md`, competitor board, cliche list | client confirms competitors |
| Brand | Lead | `rulebook.md`, `tokens.json`, rulebook PNG | Gate 1 |
| Lead | Copy, Site designer | page plan, rulebook, client picks | |
| Site designer | Lead | options board per section | client picks |
| Critic | owner agent or Launch | `critic-report.md` | pass or block, max 3 |
| Launch | Lead | launch checklist, Lighthouse report | |
| Lead | human designer | `handoff.md` | Gate 2 |

## Skills each agent uses

Repo skills (this repo, `.claude/skills`): `impeccable`, `design-taste-frontend`.
Account skills (Nikhil's claude.ai account, not in this repo): design reference library, design DNA,
premium hero no AI tells, Apple design principles, Emil design eng, GSAP motion, Three.js,
humanizer, growth marketing, code video. Tools: Playwright (`.mcp.json`), Firecrawl, Dembrandt.

## Decisions (2026-12-01)

- The Lead stays one agent for V1. Split into Discovery and Project manager later if it gets too big.
- Research proposes competitors, the client confirms or edits.
- The Critic gets 3 fix rounds, then the human designer takes the open list.
- Agents run as Claude Code subagents now, ported to the Agent SDK when the product is built.

Later agents (not in this folder yet): Product designer (app and dashboard UI) and Creative (images and video per platform).
