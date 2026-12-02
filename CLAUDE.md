# Bling

Bling builds premium websites for B2B and D2C brands with a team of Claude agents, then a human
designer finishes the last 10 to 20%. V1 is websites only. Distribution, reporting and outcome
bonuses come later. Do not build them.

## Map

| Path | What |
|---|---|
| `web/` | The V1 app (Next.js). Read `web/CLAUDE.md` before touching it. |
| `.claude/bling/BLING_RULES.md` | The product's rules (P, S, C, W, A ids). The app mirrors them in `web/lib/rules.ts`. |
| `.claude/agents/bling-*.md` | Bling's **product** agents (Lead, Research, Brand, Copy, Site designer, Motion, Critic, Launch). They design client sites. They do not write this repo's code. |
| `.claude/agents/impeccable-*.md`, `.claude/skills/` | Design skills (Impeccable, tasteskill). |
| `docs/progress.md`, `docs/features.json` | What is done and what is next. Read both at the start of a session, update both at the end. |
| `REVIEW.md` | What a review must flag. |

## How we work

1. **Ask Nikhil before any design, UX or copy direction.** Discovery first, his OK on direction,
   then build. Code that only implements an agreed direction does not need a new OK.
2. One task per session. Read `docs/progress.md`, plan, build, run the checks, commit, update progress.
3. One branch and one small pull request per task. Nikhil merges. Never push to `main`.
4. Writing rule for everything a person reads (UI copy, docs, PR text, commit messages): no em
   dash or en dash characters. Use full sentences, commas or "to".

## Coding guidelines

Adapted from [forrestchang/andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills)
(MIT), based on Andrej Karpathy's notes on LLM coding mistakes. They lean toward caution. For trivial
tasks, use judgment.

1. **Think before coding.** State your assumptions. If a request can be read two ways, say so instead
   of picking silently. If something simpler would work, say so. If you are confused, stop and ask.
2. **Simplicity first.** The least code that solves the ask. No features, abstractions or
   configurability nobody asked for. If 200 lines could be 50, rewrite it.
3. **Surgical changes.** Touch only what the task needs. Match the existing style. Do not refactor
   or reformat neighbouring code. Remove only what your own change made unused; mention other dead
   code instead of deleting it.
4. **Goal driven execution.** Turn each task into a check that proves it works ("write a test that
   reproduces the bug, then make it pass"). For multi step work, write the plan as steps, each with
   its check, and loop until the checks pass.

## Checks

Run from `web/`:

- `npm run typecheck`, `npm run lint`, `npm test` (Vitest, in `web/tests/`)
- `BLING_DEMO=1 npm run build`, then `BLING_DEMO=1 npx next start -p 3100` and
  `node scripts/clickthrough.cjs http://localhost:3100 shots` (all 7 steps at 1440 and 390 wide)

Hooks in `.claude/settings.json` typecheck after each edit in `web/`, block reading or printing
secrets, and run the typecheck again before a session reports it is done.

On GitHub, `.github/workflows/ci.yml` runs all of the above on every PR, and
`.github/workflows/claude.yml` has Claude review each PR against `REVIEW.md`. Nikhil can write
`@claude` on a PR to ask for a fix. Long runs (full builds, evals) go on GitHub Actions.
