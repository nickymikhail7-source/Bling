import { z } from "zod";

/*
 * Every Claude answer in Bling is constrained by one of these schemas
 * (structured outputs), then validated again here before it is saved.
 * Keep them flat and simple: no optional fields, no min/max constraints,
 * because the API's JSON schema support is strict about both.
 */

export const FONT_CHOICES = [
  "Inter Tight",
  "Hanken Grotesk",
  "Archivo",
  "Space Grotesk",
  "Manrope",
  "DM Sans",
  "IBM Plex Sans",
  "Big Shoulders Display",
  "Bricolage Grotesque",
  "Syne",
  "Fraunces",
  "DM Serif Display",
  "Instrument Serif",
  "Newsreader",
  "Playfair Display",
  "Cormorant Garamond",
  "JetBrains Mono",
  "Nunito",
] as const;

export const Brand = z.object({
  name: z.string().describe("Brand name. If the founder did not say it, a short working name, and set nameIsGuess true."),
  nameIsGuess: z.boolean(),
  what: z.string().describe("What they sell, in one plain line."),
  action: z.string().describe("The one action the site must get visitors to take."),
  where: z.string().describe("Market or geography, or 'not said'."),
  model: z.enum(["B2B", "D2C", "Both"]),
  vertical: z.string().describe("Industry or vertical, two or three words."),
  url: z.string().describe("Current website URL if the founder gave one, else empty string."),
});

export const Question = z.object({
  id: z.string().describe("Short snake_case id, unique in the interview."),
  topic: z.enum(["Business and goal", "Audience", "Proof", "Voice", "Type and visuals", "Structure", "Motion", "SEO and AI search"]),
  question: z.string(),
  why: z.string().describe("One line on why this matters for the site."),
  options: z
    .array(z.object({ label: z.string(), detail: z.string(), breaksCategory: z.boolean() }))
    .describe("Exactly 3 options. Exactly one has breaksCategory true: it breaks the category look."),
});

export const InterviewStart = z.object({
  brand: Brand,
  reply: z.string().describe("Bling's short reply to the founder: what it understood, in 1 or 2 sentences."),
  questions: z.array(Question).describe("The first 5 questions, most important first."),
});

export const InterviewMore = z.object({
  reply: z.string(),
  questions: z.array(Question).describe("3 to 5 follow up questions that the answers so far made necessary. Empty if nothing important is left."),
});

export const Competitor = z.object({
  name: z.string(),
  url: z.string(),
  why: z.string().describe("Why buyers compare the client with them."),
  claims: z.string().describe("What they claim, short."),
  looks: z.string().describe("How their site looks: type, colour, imagery, short."),
  source: z.enum(["searched", "known", "client"]).describe("searched: found in this web search; known: from general knowledge, unverified; client: added by the client."),
});

export const CompetitorBoard = z.object({
  reply: z.string(),
  competitors: z.array(Competitor).describe("3 to 6 competitors."),
  everyoneDoes: z.string().describe("The category cliche: what 3 or more of them share."),
  whiteSpace: z.string().describe("Where the client can stand apart, based on the answers."),
});

export const Colour = z.object({
  token: z.enum(["bg", "surface", "ink", "muted", "accent", "accent2"]),
  name: z.string().describe("A human name for the colour, like 'Cherry red'."),
  hex: z.string().describe("#RRGGBB"),
  use: z.string().describe("Where it is used, short."),
});

export const Rulebook = z.object({
  reply: z.string(),
  forWho: z.string().describe("Who the site is for, one line."),
  headFont: z.enum(FONT_CHOICES),
  headWeight: z.number().describe("Heading font weight, 400 to 900."),
  headCase: z.enum(["none", "uppercase"]),
  bodyFont: z.enum(FONT_CHOICES),
  palette: z.array(Colour).describe("Exactly one entry per token: bg, surface, ink, muted, accent, accent2."),
  voiceSay: z.array(z.string()).describe("3 example lines in the brand voice, using real facts from the brief."),
  voiceNever: z.array(z.string()).describe("3 lines the brand would never say."),
  imageStyle: z.string(),
  layoutRules: z.array(z.string()).describe("3 to 5 layout rules."),
  keepFloor: z.string().describe("What we keep from the category so buyers trust it."),
  breakCliche: z.string().describe("The 1 or 2 category cliches we break and how."),
  sliders: z.object({
    type: z.number().describe("0 quiet to 100 loud"),
    colour: z.number().describe("0 restrained to 100 rich"),
    motion: z.number().describe("0 calm to 100 cinematic"),
    density: z.number().describe("0 airy to 100 packed"),
  }),
});

export const PagePlan = z.object({
  reply: z.string(),
  siteTitle: z.string(),
  sections: z
    .array(
      z.object({
        id: z.string().describe("short snake_case id"),
        name: z.string().describe("Human name, like 'Hero' or 'How it works'."),
        purpose: z.string().describe("What this section must do for the visitor, with the facts it uses."),
        key: z.boolean().describe("true for the hero and at most 2 other sections that decide the site's feel; those get 3 options."),
      }),
    )
    .describe("6 to 9 sections for the home page, top to bottom. The first is the hero, the last is the footer."),
});

export const SectionCode = z.object({
  label: z.string().describe("Short option name, like 'Big type, one photo'."),
  note: z.string().describe("One line: what this option does differently."),
  html: z.string().describe("Inner HTML of the section. No <section>, <script>, <style>, <link> or inline event handlers."),
  css: z.string().describe("CSS for this section. Every selector starts with the scope class given in the task."),
});

export const SectionOptions = z.object({
  options: z.array(SectionCode).describe("The number of options asked for, each a different layout, not just a different colour."),
});

export const SectionRevision = z.object({
  reply: z.string().describe("One line telling the client what changed."),
  section: SectionCode,
});

export const CriticReport = z.object({
  score: z.number().describe("0 to 100. 85 or more means it would pass a senior designer."),
  verdict: z.enum(["PASS", "BLOCK"]),
  summary: z.string(),
  checks: z.array(
    z.object({
      rule: z.string().describe("Rule id, like S1 or C4, or 'rulebook'."),
      name: z.string(),
      pass: z.boolean(),
      note: z.string(),
    }),
  ),
  fixes: z
    .array(
      z.object({
        sectionId: z.string(),
        rule: z.string(),
        fix: z.string().describe("A concrete instruction the designer agent can follow."),
      }),
    )
    .describe("Ranked by how much they hurt. Empty when PASS."),
});

export const LaunchPack = z.object({
  metaTitle: z.string(),
  metaDescription: z.string(),
  ogTitle: z.string(),
  ogDescription: z.string(),
  jsonLd: z.string().describe("schema.org JSON-LD for the organisation or product, as a JSON string. Only facts from the brief."),
  llmsTxt: z.string().describe("llms.txt content in markdown: who they are, what they sell, key facts, main action."),
  pageMarkdown: z.string().describe("Clean markdown version of the home page."),
  faq: z.array(z.object({ q: z.string(), a: z.string() })).describe("3 to 5 buyer questions the site answers, from the brief only."),
});

export const PhotoPlan = z.object({
  slots: z.array(
    z.object({
      slot: z.string().describe("The slot key exactly as given."),
      uploadId: z.string().describe("Id of the client's upload that truly fits this spot, or empty string if none fits."),
      stockQuery: z.string().describe("A 2 to 5 word stock photo search for this spot, concrete and visual, like 'saffron threads close up'. No brand names."),
      shotPrompt: z
        .string()
        .describe("Direction for an AI photo of this spot, 40 to 90 words: subject, setting, light, lens and framing, mood, matching the rulebook's colours and feel. Photographic and specific. If the product appears, say the product must stay exactly as in the reference photos. No text, logos or watermarks in the image."),
      refIds: z.array(z.string()).describe("Ids of uploads that show the client's real product and should be used as references for this AI shot, best first, at most 3. Empty if the shot shows no product or no upload shows it."),
    }),
  ),
});

export const RulebookEdit = Rulebook;

export type BrandT = z.infer<typeof Brand>;
export type QuestionT = z.infer<typeof Question>;
export type CompetitorT = z.infer<typeof Competitor>;
export type RulebookT = z.infer<typeof Rulebook>;
export type PagePlanT = z.infer<typeof PagePlan>;
export type SectionCodeT = z.infer<typeof SectionCode>;
export type CriticReportT = z.infer<typeof CriticReport>;
export type LaunchPackT = z.infer<typeof LaunchPack>;
