# What a review of Bling should flag

Read by Claude when it reviews a pull request, and by Nikhil. Focus on what would break the product
or its promises. Skip style nits that a linter would catch.

## Always flag

1. A Claude call without a schema from `web/lib/schemas.ts`, or output used without zod validation.
2. Section HTML or CSS that reaches the page without `cleanHtml` / `cleanCss`, or an iframe that
   loses its sandbox.
3. Anything that could expose a secret: reading `.env.local`, logging the API key or request
   headers, sending keys to the browser.
4. A change that breaks demo mode (a new step or schema with no answer in `lib/demo.ts`).
5. A model id hard coded outside `MODEL` in `web/lib/ai.ts`.
6. Em dash or en dash characters in anything a person reads: UI copy, docs, prompts that write copy.
7. Work outside V1 scope (distribution, reporting, outcome bonuses).

## Needs Nikhil's review before merge

Changes to prompts (`web/lib/agents.ts`), `BLING_RULES.md` or `web/lib/rules.ts`, `web/lib/ai.ts`,
`web/lib/schemas.ts`, UI copy or styles. Say so at the top of the review.

## Can merge on a glance once checks pass

Tests, docs, lint fixes, dependency patch updates.
