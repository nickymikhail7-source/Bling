# Progress

Newest first. Each session adds a short entry: what changed, what was checked, what is next.

## 2026-12-02: Coding harness, part 1

- Merged the agent team (PR 3) and the V1 app (PR 4) into `main`. Before merging: typecheck passed,
  demo build passed, demo click through passed at 1440 and 390.
- Added `CLAUDE.md` (with the Karpathy coding guidelines), `web/CLAUDE.md`, `REVIEW.md`,
  `.claude/settings.json` (permissions and hooks), this file and `features.json`.
- Next: CI on GitHub Actions, Claude review through the Claude Code GitHub Action, ESLint, unit
  tests, then the nightly prompt quality loop.

## Known gaps

- Live Claude API mode has been run only once, on Nikhil's Mac (the interview step worked).
- Not built yet: sign in, photo uploads, inner pages, hosting and custom domains.
- The marketing site (PR 2) is not merged.
