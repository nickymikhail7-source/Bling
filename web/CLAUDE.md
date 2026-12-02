# Bling app (web/)

Next.js App Router app. `README.md` here explains the 7 steps and how to run it.

## Rules for this code

- **Every Claude call uses structured outputs**: a JSON schema from `lib/schemas.ts` in
  `output_config.format`, validated again with zod, one retry. No free text parsing. This is what
  broke the old prototype.
- **Demo mode must keep working.** With no `ANTHROPIC_API_KEY` (or `BLING_DEMO=1`), `lib/demo.ts`
  stands in for Claude. Any new step or schema needs a demo answer too, or the click through fails.
- **Section HTML is untrusted.** It goes through `cleanHtml` and `cleanCss` in `lib/render.ts` and is
  shown in a sandboxed iframe. Never bypass them.
- **The model id lives in one place**: `MODEL` in `lib/ai.ts`. Do not hard code it elsewhere.
- **Secrets**: never read, print or log `.env.local` or the API key. Use `.env.example` for docs.
- **Product rules** come from `.claude/bling/BLING_RULES.md`. Change `lib/rules.ts` and that file
  together, and only with Nikhil's OK.
- Lint has 4 rules set to warn for problems already in `components/Studio.tsx` and `app/page.tsx`
  (see `eslint.config.mjs`). Fix them in their own PR, then turn the rules back to errors.
- Prompts in `lib/agents.ts` change product quality without breaking any test. Treat a prompt edit
  like a design change: say what you changed and why, and wait for Nikhil's review.

## Checks

```sh
npm run typecheck
npm run lint
npm test
BLING_DEMO=1 npm run build
BLING_DEMO=1 npx next start -p 3100 &
node scripts/clickthrough.cjs http://localhost:3100 shots
```
