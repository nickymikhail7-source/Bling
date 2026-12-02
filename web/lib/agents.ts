import { structured, research, isDemo } from "./ai";
import * as S from "./schemas";
import { BLING_RULES, LEAD_VOICE, DESIGN_CONTRACT } from "./rules";
import { briefText, competitorText, rulebookText, type Project, type BuiltSection } from "./project";
import * as demo from "./demo";

/*
 * The Bling agent team from the agent map, each as a function.
 * Lead (interview, plan), Research (competitors), Brand (rulebook),
 * Site designer (sections, revisions), Critic, Launch.
 * Each returns plain data; the run route saves it to the project.
 */

const sys = (role: string) => `${role}\n\n${BLING_RULES}`;

export async function leadStartInterview(prompt: string) {
  if (isDemo()) return demo.interviewStart(prompt);
  return structured({
    schema: S.InterviewStart,
    effort: "medium",
    system: sys(
      `${LEAD_VOICE}\nYou run discovery for a new website. Read the founder's prompt, pull out the facts they gave, and write the first questions a top designer would ask THIS brand. Questions must be specific to their business, not a generic form. Never ask for something the prompt already answers. Each question has exactly 3 options a founder can pick with one tap; exactly one of them breaks the category look.`,
    ),
    user: `Founder's prompt:\n"""${prompt}"""\n\nReturn the brand facts, a 1 to 2 sentence reply, and the first 5 questions.`,
  });
}

export async function leadMoreQuestions(p: Project) {
  if (isDemo()) return demo.interviewMore(p);
  return structured({
    schema: S.InterviewMore,
    effort: "medium",
    system: sys(
      `${LEAD_VOICE}\nYou are mid interview. Based on the answers so far, ask only the follow ups that would change the website: type and visual feel, page structure, proof, motion, search. Skip anything already known. Same option rules: 3 options, exactly one breaks the category look.`,
    ),
    user: `${briefText(p)}\n\nAlready asked ids: ${p.questions.map((q) => q.id).join(", ")}\nReturn up to 5 new questions, or none if the brief is complete.`,
  });
}

export async function researchCompetitors(p: Project) {
  if (isDemo()) return demo.competitors(p);
  const notes = await research({
    system: `You are Bling's Research agent. Find the real companies buyers compare this client with. Report only facts you saw in search results. Mark anything else as a guess.`,
    user: `${briefText(p)}\n\nSearch the web for 4 to 6 direct competitors of this brand in its market. For each give the name, homepage URL, what they claim, and anything you can tell about how their site looks. Then say what 3 or more of them share.`,
  });
  return structured({
    schema: S.CompetitorBoard,
    effort: "low",
    system: sys(`You are Bling's Research agent. Turn research notes into a competitor board for the client to confirm.`),
    user: `${briefText(p)}\n\nResearch notes (with sources):\n${notes}\n\nReturn 3 to 6 competitors. Set source to "searched" only for companies that appear in the sources above, otherwise "known". Write the reply as the Lead asking the client: are these the right ones?`,
  });
}

export async function brandRulebook(p: Project, change?: string) {
  if (isDemo()) return demo.rulebook(p, change);
  return structured({
    schema: S.Rulebook,
    effort: "high",
    system: sys(
      `You are Bling's Brand agent. Write the rulebook every other agent builds from. Every choice must trace to a client answer or a research fact (P3), and must avoid the category cliche found in research (P1). Colours must pass WCAG AA: ink on bg and on-accent text on accent. Keep it short enough to read in 3 minutes.`,
    ),
    user: `${briefText(p)}\n\nCompetitors:\n${competitorText(p)}\n\n${
      p.rulebook && change
        ? `Current rulebook:\n${rulebookText(p.rulebook)}\n\nThe client asked for this change: "${change}". Return the full rulebook with only that change applied, and a one line reply saying what changed.`
        : "Write the rulebook. The reply is the Lead asking: does this feel like you?"
    }`,
  });
}

export async function leadPagePlan(p: Project) {
  if (isDemo()) return demo.plan(p);
  return structured({
    schema: S.PagePlan,
    effort: "medium",
    system: sys(`${LEAD_VOICE}\nPlan the home page section by section from the approved rulebook and interview. Follow the client's structure answers.`),
    user: `${briefText(p)}\n\nRulebook:\n${rulebookText(p.rulebook!)}\n\nReturn 6 to 9 sections. Mark the hero and at most 2 other deciding sections as key.`,
  });
}

function sectionTask(p: Project, s: BuiltSection, idx: number) {
  const plan = p.sections.map((x, i) => `${i + 1}. ${x.name}${x.id === s.id ? "  <= THIS ONE" : ""}: ${x.purpose}`).join("\n");
  return `${briefText(p)}\n\nRulebook:\n${rulebookText(p.rulebook!)}\n\nPage plan:\n${plan}\n\nYou are writing section ${idx + 1}: "${s.name}" (id ${s.id}). Scope class: .s-${s.id}\nPurpose: ${s.purpose}`;
}

export async function designSection(p: Project, sectionId: string) {
  const idx = p.sections.findIndex((s) => s.id === sectionId);
  const s = p.sections[idx];
  const count = s.key ? 3 : 1;
  if (isDemo()) return demo.section(p, s, count);
  return structured({
    schema: S.SectionOptions,
    effort: s.key ? "high" : "medium",
    maxTokens: 64000,
    system: sys(`You are Bling's Site designer and Copy agent in one. You write premium, production quality section code from the rulebook only.\n\n${DESIGN_CONTRACT}`),
    user: `${sectionTask(p, s, idx)}\n\nReturn ${count} option${count > 1 ? "s that differ in layout and composition, not just colour. Make one of them the bold option that breaks the category cliche" : ""}.`,
  });
}

export async function reviseSection(p: Project, sectionId: string, ask: string) {
  const idx = p.sections.findIndex((s) => s.id === sectionId);
  const s = p.sections[idx];
  const current = s.options[s.picked];
  if (isDemo()) return demo.revise(p, s, ask);
  return structured({
    schema: S.SectionRevision,
    effort: "medium",
    maxTokens: 48000,
    system: sys(`You are Bling's Site designer. Change one section exactly as asked, keep everything else the same, and stay inside the rulebook.\n\n${DESIGN_CONTRACT}`),
    user: `${sectionTask(p, s, idx)}\n\nCurrent code:\nLABEL: ${current.label}\nHTML:\n${current.html}\nCSS:\n${current.css}\n\nChange requested: "${ask}"\nReturn the full updated section and one line telling the client what changed.`,
  });
}

export async function critic(p: Project, pageHtml: string, round: number) {
  if (isDemo()) return demo.critic(p, round);
  return structured({
    schema: S.CriticReport,
    effort: "high",
    system: sys(
      `You are Bling's Critic. You are paid to say no. Check the page against every rule above and against the client's rulebook. Then judge it like a senior designer: does it look like THIS brand or like the category average? Score 0 to 100; PASS needs 85 or more and no failed rule in S, C1, C3, C4 or C5. Fixes must name the section id and be concrete enough to apply without asking.`,
    ),
    user: `Round ${round} of 3.\n\n${briefText(p)}\n\nRulebook:\n${rulebookText(p.rulebook!)}\n\nSection ids: ${p.sections.map((s) => s.id).join(", ")}\n\nThe page code:\n${pageHtml}`,
  });
}

export async function launchPack(p: Project, pageText: string) {
  if (isDemo()) return demo.launch(p);
  return structured({
    schema: S.LaunchPack,
    effort: "low",
    system: sys(`You are Bling's Launch agent. Write the SEO and AI search pack for the site. Only facts from the brief and the page. Meta title under 60 characters, description under 155.`),
    user: `${briefText(p)}\n\nPage text:\n${pageText}`,
  });
}

/** Matches the client's photos to photo spots by looking at them, and writes a stock search for every spot. */
export async function planPhotos(
  p: Project,
  slots: { key: string; section: string; label: string; ratio: string }[],
  uploads: { id: string; name: string; bytes: Uint8Array; type: string; used: boolean }[],
) {
  if (isDemo()) return demo.photoPlan(slots, uploads);
  const blocks = uploads.flatMap((u) => [
    { type: "text" as const, text: `Upload ${u.id} (file "${u.name}")${u.used ? ", already placed elsewhere so not free for uploadId, but fine as an AI reference" : ""}:` },
    { type: "image" as const, source: { type: "base64" as const, media_type: u.type as "image/jpeg" | "image/png" | "image/webp", data: Buffer.from(u.bytes).toString("base64") } },
  ]);
  return structured({
    schema: S.PhotoPlan,
    effort: "low",
    blocks,
    system: sys(`You are Bling's Site designer placing photos. The client's own photos always beat stock. Use each upload at most once, and only where it truly shows what the spot describes. Never put a stock photo of a different product where the client's real product should be: if a spot must show the client's own product and no upload fits, still write a stock query for the setting or ingredients, not a fake product.
For spots with no upload, also direct an AI photo shoot. The AI keeps the product identical to the reference uploads you list in refIds. Never ask the AI to show the client's product, packaging or people unless an upload shows it and you list it in refIds; without a reference, direct a shot of the setting, materials, process or mood instead. All shots on one page should feel like one shoot: same light, palette and lens family, taken from the rulebook.

Rulebook:
${p.rulebook ? rulebookText(p.rulebook) : "not set"}`),
    user: `${briefText(p)}\n\nPhoto spots on the page:\n${slots.map((s) => `- ${s.key} in ${s.section} (ratio ${s.ratio}): ${s.label}`).join("\n")}\n\n${uploads.length ? `The client uploaded ${uploads.length} photos, shown above. Only uploads not marked "already placed" can be an uploadId.` : "The client has not uploaded photos."}\nReturn one entry per spot.`,
  });
}
