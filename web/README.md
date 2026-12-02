# Bling app (V1)

Bling builds a premium home page for any B2B or D2C brand, with the client in the loop at every step:

1. **Start**: the founder describes the brand in their own words.
2. **Interview**: questions written for that brand, one at a time, 3 options each (one breaks the category look). A second round of follow ups is generated from the answers.
3. **Competitors**: Research searches the web, proposes 3 to 6 competitors, the client removes or adds, then confirms.
4. **Rulebook** (gate 1): type, colour, voice and layout rules, with Type, Colour, Motion and Density sliders and a live sample.
5. **Build**: the page plan, then each section designed by Claude as real HTML and CSS from the rulebook. Key sections get 3 options to pick from. Ask for changes in plain words.
6. **Review**: click anything on the page to comment, apply comments, then the Critic checks the page against BLING_RULES and the rulebook, fixes what it blocks, at most 3 rounds, then hands the open list to a human designer.
7. **Launch** (gate 2): SEO title and description, schema.org JSON-LD, llms.txt, FAQ, checks, and a zip download with a designer handoff note.

## How it is built

- **Next.js** (App Router) in this folder, deployable to Vercel as is (set the project root to `web`).
- **Claude API** through `@anthropic-ai/sdk`. Every call uses structured outputs (`output_config.format` with a JSON schema from `lib/schemas.ts`), is validated again with zod and retried once. That is what fixes the prototype's "Claude answered in a shape Bling could not read" error. Calls stream, so long answers do not time out, and each step is one short call, so nothing runs for long in one request.
- **Agents** in `lib/agents.ts`: Lead, Research (with Anthropic's web search tool), Brand, Site designer, Critic, Launch. Shared rules in `lib/rules.ts` mirror `.claude/bling/BLING_RULES.md`.
- **Rendering** in `lib/render.ts`: the rulebook becomes CSS variables, the sliders move those variables, and Claude's section code may only use them. Section code is sanitised (no scripts, no inline handlers, scoped CSS) and previewed in a sandboxed iframe.
- **Storage** in `lib/store.ts`: Supabase when configured (`supabase/schema.sql`), otherwise JSON files in `web/.data`.
- **Photos** in `lib/photos.ts` and `lib/fill.ts`: at Review the brand uploads its own photos and Claude looks at each one and places it in the best photo spot. Spots left empty get an AI photo from Higgsfield (`lib/higgsfield.ts`, Marketing Studio Image) when `HIGGSFIELD_API_KEY` is set, made one per request with the brand's uploads as product references so the product stays real. Claude writes each shot's direction from the rulebook. Pexels (`PEXELS_API_KEY`, free at pexels.com/api) is the backup when Higgsfield is off or fails. Every spot can be swapped. Uploads go to the Supabase storage bucket `photos` (public) or to `web/.data/uploads`. The download copies every used photo into `img/` and writes `photo-credits.txt` (Pexels credits and Higgsfield prompts).

## Run it

```sh
cd web
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY for live mode
npm run dev                  # http://localhost:3000
```

Without `ANTHROPIC_API_KEY` Bling runs in **demo mode**: a simple stand in for Claude that still reads the prompt (name, B2B or D2C) so every screen can be clicked through. Live mode uses `claude-opus-5-5` by default (`BLING_MODEL` to change).

## Test

```sh
BLING_DEMO=1 npm run build && BLING_DEMO=1 npx next start -p 3100 &
node scripts/clickthrough.cjs http://localhost:3100 shots
```

Clicks through all 7 steps at 1440 and 390 wide, fails on page errors, console errors or horizontal scroll, and saves screenshots to `shots/`.

## Not in this version

Sign in (Supabase Auth), inner pages, hosting and custom domains, rendering screenshots for the Critic (it reads the code today).
