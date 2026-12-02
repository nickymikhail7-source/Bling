# Progress

Newest first. Each session adds a short entry: what changed, what was checked, what is next.

## 2026-12-02: Coding harness, part 1

- Merged the agent team (PR 3) and the V1 app (PR 4) into `main`. Before merging: typecheck passed,
  demo build passed, demo click through passed at 1440 and 390.
- Added `CLAUDE.md` (with the Karpathy coding guidelines), `web/CLAUDE.md`, `REVIEW.md`,
  `.claude/settings.json` (permissions and hooks), this file and `features.json`.
- Added CI (`.github/workflows/ci.yml`): typecheck, ESLint, Vitest, demo build and the click
  through on every PR. Added Claude review and `@claude` fixes (`.github/workflows/claude.yml`),
  which need the `CLAUDE_CODE_OAUTH_TOKEN` secret.
- Unit tests found that `cleanHtml` could be tricked into rebuilding a `<script>` tag from nested
  pieces (`<scr<script>ipt>`) and let `<img/onerror=...>` through. Fixed in `lib/render.ts`.
- Next: fix the 4 lint warnings in `Studio.tsx` and `page.tsx`, then the nightly prompt quality
  loop (autoresearch pattern, fixed test brands: one D2C, one B2B, plus moring.ai).

## Known gaps

- Live Claude API mode has been run only once, on Nikhil's Mac (the interview step worked).
- Not built yet: sign in, photo uploads, inner pages, hosting and custom domains.
- The marketing site (PR 2) is not merged.
