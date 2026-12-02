/*
 * Demo mode: a stand in for Claude used when no API key is set, so the whole
 * flow can be clicked through and tested. It is deliberately simple, but it
 * still reads what the founder typed (name, product, B2B or D2C), so the
 * output follows the prompt instead of a fixed sample.
 */
import type { Project, BuiltSection } from "./project";
import type * as T from "./schemas";
import type { z } from "zod";
import * as S from "./schemas";

type Out<X extends z.ZodType> = z.infer<X>;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const DELAY = Number(process.env.BLING_DEMO_DELAY ?? 400);

function guessName(prompt: string): { name: string; guess: boolean } {
  const m =
    prompt.match(/(?:called|named|brand is|company is|we are|we're|i run|this is)\s+([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,3})/i) ||
    prompt.match(/^([A-Z][\w&'.-]*(?:\s+[A-Z][\w&'.-]*){0,3})\s+(?:is|makes|sells|builds|helps)/);
  if (m) return { name: m[1].replace(/[.,]$/, ""), guess: false };
  const caps = prompt.match(/\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\b/);
  if (caps && !/^(We|I|Our|The|A)\b/.test(caps[1])) return { name: caps[1], guess: true };
  return { name: "Your brand", guess: true };
}

function isB2B(prompt: string) {
  return /\b(b2b|saas|software|platform|api|enterprise|teams|companies|businesses|clients|manufactur|logistics|compliance|fintech|agency|consult)/i.test(prompt);
}

function firstSentence(prompt: string) {
  const s = prompt.split(/(?<=[.!?])\s/)[0].trim();
  return s.length > 140 ? s.slice(0, 137) + "..." : s;
}

function actionFrom(prompt: string, b2b: boolean) {
  const m = prompt.match(/(?:get people to|want (?:people|visitors|buyers) to|so (?:people|they) can)\s+([^.]+)/i);
  if (m) return m[1].trim();
  return b2b ? "Book a demo" : "Buy the first order";
}

function q(id: string, topic: T.QuestionT["topic"], question: string, why: string, opts: [string, string, boolean][]): T.QuestionT {
  return { id, topic, question, why, options: opts.map(([label, detail, breaksCategory]) => ({ label, detail, breaksCategory })) };
}

export async function interviewStart(prompt: string): Promise<Out<typeof S.InterviewStart>> {
  await wait(DELAY);
  const { name, guess } = guessName(prompt);
  const b2b = isB2B(prompt);
  const what = firstSentence(prompt);
  return {
    brand: {
      name,
      nameIsGuess: guess,
      what,
      action: actionFrom(prompt, b2b),
      where: /india|bangalore|mumbai|delhi/i.test(prompt) ? "India" : "not said",
      model: b2b ? "B2B" : "D2C",
      vertical: b2b ? "B2B services" : "Consumer brand",
      url: (prompt.match(/https?:\/\/\S+|\b[\w-]+\.(?:com|in|io|co|ai)\b/) || [""])[0],
    },
    reply: `Got it: ${name}${guess ? " (working name, tell me if it's wrong)" : ""}. I'll ask a few questions, one at a time, then look at who you compete with.`,
    questions: b2b
      ? [
          q("buyer", "Audience", `Who signs off on buying ${name}?`, "It sets the tone and the proof we lead with.", [
            ["Founders and CEOs", "Small teams, fast decisions", false],
            ["A department head", "Needs to convince finance and IT", false],
            ["The people who use it", "Bottom up, they try it first", true],
          ]),
          q("worry", "Proof", "What stops a good buyer from saying yes today?", "We answer it right next to the main button (C4).", [
            ["Switching is painful", "Show how setup works", false],
            ["They don't trust a new name", "Lead with proof and security", false],
            ["They think it's expensive", "Show price early and plainly", true],
          ]),
          q("proof", "Proof", "What proof do you have that we can show?", "We never invent quotes or numbers.", [
            ["Named customers and quotes", "We'll use them in the hero", false],
            ["Numbers from real usage", "Lead with one hard number", false],
            ["Nothing public yet", "We show the product itself instead", true],
          ]),
          q("voice", "Voice", `How should ${name} sound?`, "Sets every line of copy.", [
            ["Calm expert", "Short, exact, no hype", false],
            ["Friendly operator", "Plain words, a bit of warmth", false],
            ["Blunt and opinionated", "Says what others won't", true],
          ]),
          q("type", "Type and visuals", "Which type feels most like you?", "Type is most of a premium look.", [
            ["Clean grotesk", "Modern, quiet, very legible", false],
            ["Condensed and heavy", "Loud headlines, confident", true],
            ["Serif headlines", "Editorial, considered", false],
          ]),
        ]
      : [
          q("customer", "Audience", `Who is ${name}'s best customer today?`, "It sets the tone, the photos and the reading level.", [
            ["Busy professionals", "Want quality without effort", false],
            ["Enthusiasts", "Care about origin and process", false],
            ["Gift buyers", "Buying for someone else", true],
          ]),
          q("worry", "Proof", "What makes a first time buyer hesitate?", "We answer it right next to the main button (C4).", [
            ["Price feels high", "Show what makes it worth it", false],
            ["Not sure it's for them", "Show who it's for, plainly", false],
            ["Never heard of you", "Lead with a real story and proof", true],
          ]),
          q("hero_visual", "Type and visuals", "What should people see first?", "The hero shows the real product, never abstract art (S4).", [
            ["The product in a hand", "Close, real, tactile", false],
            ["Where it comes from", "The place, the people, the making", true],
            ["The product on its own", "Clean, studio, lots of space", false],
          ]),
          q("voice", "Voice", `How should ${name} sound?`, "Sets every line of copy.", [
            ["Warm and plain", "Like a friend who knows", false],
            ["Precise and factual", "Numbers, origin, process", true],
            ["Playful", "Light and a bit cheeky", false],
          ]),
          q("type", "Type and visuals", "Which type feels most like you?", "Type is most of a premium look.", [
            ["Big condensed caps", "Loud and confident", true],
            ["Clean modern sans", "Quiet and premium", false],
            ["Elegant serif", "Crafted, editorial", false],
          ]),
        ],
  };
}

export async function interviewMore(p: Project): Promise<Out<typeof S.InterviewMore>> {
  await wait(DELAY);
  if (p.interviewRounds >= 2) return { reply: "That's everything I need.", questions: [] };
  const name = p.brand?.name ?? "you";
  return {
    reply: "Thanks. A few more, now that I know the basics.",
    questions: [
      q("structure", "Structure", "How long should the home page be?", "Decides how much we explain before the main button.", [
        ["Short and sharp", "5 or 6 sections, one action", false],
        ["Tell the full story", "8 or 9 sections, more proof", false],
        ["One long scroll with the product at the centre", "Show, don't tell", true],
      ]),
      q("motion", "Motion", "How much movement do you want?", "At most 2 motion moments per page (S2).", [
        ["Almost none", "Calm, fast, still", false],
        ["A little, where it explains", "One or two moments", false],
        ["Bold, one big moment", "A hero that moves", true],
      ]),
      q("search", "SEO and AI search", `What do people search for before they find ${name}?`, "Shapes headings, FAQ and llms.txt.", [
        ["The category name", "Compete on the obvious term", false],
        ["The problem they have", "Answer the question they ask", false],
        ["A brand or person they trust", "Ride a comparison", true],
      ]),
    ],
  };
}

export async function competitors(p: Project): Promise<Out<typeof S.CompetitorBoard>> {
  await wait(DELAY);
  const v = p.brand?.vertical ?? "the category";
  return {
    reply: "Demo mode can't search the web, so these are placeholders. With an API key, Research searches for your real competitors. Edit the list either way.",
    competitors: ["Category leader", "The cheap option", "The new challenger", "The premium player"].map((n, i) => ({
      name: `${n} (demo)`,
      url: "",
      why: ["Most buyers know them first", "Buyers compare on price", "Same audience, louder marketing", "Owns the high end"][i],
      claims: ["Trusted by thousands", "Lowest price", "Built for modern teams", "Uncompromising quality"][i],
      looks: ["White, blue, stock photos", "Busy, red badges", "Gradient hero, 3D blobs", "Black, serif, slow video"][i],
      source: "known" as const,
    })),
    everyoneDoes: `In ${v}, most sites lead with vague claims, stock photos and a wall of equal feature cards.`,
    whiteSpace: `Lead with one hard, specific fact about ${p.brand?.name ?? "the brand"} and show the real thing.`,
  };
}

const ROUND_SLIDER = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function rulebook(p: Project, change?: string): Promise<Out<typeof S.Rulebook>> {
  await wait(DELAY);
  const b2b = p.brand?.model === "B2B";
  const typeAns = (p.answers["type"] ?? "").toLowerCase();
  const headFont = typeAns.includes("condensed") || typeAns.includes("caps") ? "Big Shoulders Display" : typeAns.includes("serif") ? "Fraunces" : b2b ? "Inter Tight" : "Bricolage Grotesque";
  const base: Out<typeof S.Rulebook> = p.rulebook ?? {
    reply: "Here's your rulebook. Drag the sliders until it feels right. Nothing gets built until you approve it.",
    forWho: p.answers["customer"] || p.answers["buyer"] || "Not said yet",
    headFont,
    headWeight: headFont === "Big Shoulders Display" ? 900 : headFont === "Fraunces" ? 600 : 750,
    headCase: headFont === "Big Shoulders Display" ? "uppercase" : "none",
    bodyFont: b2b ? "IBM Plex Sans" : "Hanken Grotesk",
    palette: b2b
      ? [
          { token: "bg", name: "Paper", hex: "#F6F5F1", use: "Page background" },
          { token: "surface", name: "White", hex: "#FFFFFF", use: "Panels" },
          { token: "ink", name: "Ink", hex: "#121417", use: "Text" },
          { token: "muted", name: "Slate", hex: "#5B616B", use: "Secondary text" },
          { token: "accent", name: "Signal green", hex: "#0F7B53", use: "Main action only" },
          { token: "accent2", name: "Sand", hex: "#E9E1CF", use: "Tinted bands" },
        ]
      : [
          { token: "bg", name: "Cream", hex: "#FBF6EE", use: "Page background" },
          { token: "surface", name: "White", hex: "#FFFFFF", use: "Panels" },
          { token: "ink", name: "Roast", hex: "#24160F", use: "Text" },
          { token: "muted", name: "Bark", hex: "#6E5A4E", use: "Secondary text" },
          { token: "accent", name: "Cherry red", hex: "#C8102E", use: "Main action only" },
          { token: "accent2", name: "Leaf", hex: "#B9D99B", use: "Tags and tints" },
        ],
    voiceSay: [`${p.brand?.what ?? ""}`.slice(0, 80), "Here is exactly what you get.", "Start with one, keep what you like."],
    voiceNever: ["Elevate your experience.", "Crafted with passion.", "The all-in-one solution."],
    imageStyle: b2b ? "Real product screens and real people at work, natural light." : "The product in a real hand, close up, daylight, no props.",
    layoutRules: ["One idea per screen", "Equal side edges everywhere", "Main action visible in the first screen"],
    keepFloor: b2b ? "Clear pricing route, security note, demo button." : "Price, what's in the box, delivery.",
    breakCliche: "No stock photos and no wall of icon cards: one big specific fact instead.",
    sliders: { type: 60, colour: 50, motion: 35, density: 40 },
  };
  if (!change) return base;
  const c = change.toLowerCase();
  const next = { ...base, sliders: { ...base.sliders } };
  if (/warm|red|rich|colou?r/.test(c)) next.sliders.colour = ROUND_SLIDER(next.sliders.colour + 25);
  if (/bigger|louder|bold/.test(c)) next.sliders.type = ROUND_SLIDER(next.sliders.type + 20);
  if (/smaller|quiet/.test(c)) next.sliders.type = ROUND_SLIDER(next.sliders.type - 20);
  if (/serif/.test(c)) next.headFont = "Fraunces";
  if (/sans|modern/.test(c)) next.headFont = "Inter Tight";
  next.reply = `Done (demo): I applied "${change}" as best I can without Claude.`;
  return next;
}

export async function plan(p: Project): Promise<Out<typeof S.PagePlan>> {
  await wait(DELAY);
  const b2b = p.brand?.model === "B2B";
  const name = p.brand?.name ?? "Brand";
  const sections = b2b
    ? [
        ["hero", "Hero", "Say what it is, who it is for and the main action, with the worry answered by the button.", true],
        ["proof", "Proof", "Show the strongest real proof the client gave.", false],
        ["how", "How it works", "Three plain steps from sign up to value.", true],
        ["product", "The product", "Show the real UI and what it does.", false],
        ["security", "Security", "Answer the trust question for the buyer.", false],
        ["pricing", "Pricing", "Plain price route.", true],
        ["cta", "Final call", "Main action again with the form open.", false],
        ["footer", "Footer", "Links, contact, legal.", false],
      ]
    : [
        ["hero", "Hero", "Say what it is, who it is for and the main action, with the worry answered by the button.", true],
        ["story", "Where it comes from", "The origin and the making, specific.", true],
        ["product", "The product", "What you get, the price, what's in the box.", true],
        ["how", "How it works", "Order, delivery, what happens next.", false],
        ["reviews", "What customers say", "Real quotes only, placeholders if none.", false],
        ["faq", "Questions", "Answer the buyer's worries.", false],
        ["footer", "Footer", "Links, contact, legal.", false],
      ];
  return {
    reply: `Here's the plan for ${name}'s home page. Building it section by section now.`,
    siteTitle: name,
    sections: sections.map(([id, nm, purpose, key]) => ({ id: id as string, name: nm as string, purpose: purpose as string, key: key as boolean })),
  };
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

export async function section(p: Project, s: BuiltSection, count: number): Promise<Out<typeof S.SectionOptions>> {
  await wait(DELAY);
  const name = esc(p.brand?.name ?? "Brand");
  const what = esc(p.brand?.what ?? "");
  const action = esc(p.brand?.action ?? "Get started");
  const sc = `.s-${s.id}`;
  const wrap = `${sc}{padding:var(--pad-section) var(--gutter)}${sc} .in{max-width:var(--maxw);margin-inline:auto}`;
  const h2 = `${sc} h2{font-family:var(--font-head);font-weight:var(--head-weight);text-transform:var(--head-case);font-size:var(--fs-h2);line-height:1;letter-spacing:-.02em;margin:0 0 var(--gap)}${sc} p{font-size:var(--fs-body);color:var(--muted);max-width:60ch;line-height:1.55}`;
  const opts: T.SectionCodeT[] = [];
  if (s.id === "hero") {
    const h1 = `${sc} h1{font-family:var(--font-head);font-weight:var(--head-weight);text-transform:var(--head-case);font-size:var(--fs-display);line-height:.92;letter-spacing:-.03em;margin:0 0 var(--gap)}${sc} .lead{font-size:var(--fs-lead);color:var(--ink);max-width:34ch;line-height:1.4}${sc} .act{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:calc(var(--gap)*1.2)}${sc} .obj{font-size:var(--fs-small);color:var(--muted)}`;
    opts.push({
      label: "Big type, one photo",
      note: "Headline left, one real photo right.",
      html: `<div class="in grid"><div><h1 data-reveal>${name}</h1><p class="lead">${what}</p><div class="act"><a class="bl-btn" href="#">${action}</a><span class="obj">[Answer to the main worry, from the interview]</span></div></div><div class="bl-img" role="img" aria-label="${name} product in a real hand, daylight, close up" style="aspect-ratio:4/5"></div></div>`,
      css: `${wrap}${h1}${sc} .grid{display:grid;grid-template-columns:1.1fr .9fr;gap:calc(var(--gap)*2);align-items:center}@media (max-width:760px){${sc} .grid{grid-template-columns:1fr}}`,
    });
    if (count > 1)
      opts.push({
        label: "Full bleed photo",
        note: "Photo fills the screen, headline sits on a solid band.",
        html: `<div class="bl-img" role="img" aria-label="Where ${name} is made, wide shot, real people" style="aspect-ratio:16/7"></div><div class="in band"><h1>${name}</h1><div><p class="lead">${what}</p><div class="act"><a class="bl-btn" href="#">${action}</a><a class="bl-btn bl-btn--ghost" href="#">See how it works</a></div></div></div>`,
        css: `${sc}{padding:0 0 var(--pad-section)}${sc} .in{max-width:var(--maxw);margin-inline:auto;padding:0 var(--gutter)}${h1}${sc} .band{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);margin-top:calc(var(--gap)*-2);background:var(--bg);padding-top:var(--gap);position:relative}@media (max-width:760px){${sc} .band{grid-template-columns:1fr;margin-top:0}}`,
      });
    if (count > 2)
      opts.push({
        label: "Bold fact first",
        note: "Breaks the category: one hard fact as the headline.",
        html: `<div class="in"><h1>[One hard fact about ${name}]</h1><div class="row"><p class="lead">${what}</p><div class="act"><a class="bl-btn" href="#">${action}</a></div></div><div class="bl-img" role="img" aria-label="${name} product, studio, lots of space" style="aspect-ratio:21/9;margin-top:var(--gap)"></div></div>`,
        css: `${wrap}${h1}${sc} h1{color:var(--accent)}${sc} .row{display:flex;justify-content:space-between;gap:var(--gap);flex-wrap:wrap;align-items:end}`,
      });
  } else if (s.id === "footer") {
    opts.push({
      label: "Simple footer",
      note: "Name, links, contact.",
      html: `<div class="in"><strong>${name}</strong><nav><a href="#">About</a><a href="#">Contact</a><a href="#">Privacy</a></nav></div>`,
      css: `${sc}{padding:calc(var(--pad-section)*.5) var(--gutter);border-top:1px solid var(--line)}${sc} .in{max-width:var(--maxw);margin-inline:auto;display:flex;justify-content:space-between;gap:var(--gap);flex-wrap:wrap}${sc} nav{display:flex;gap:20px}${sc} a{color:var(--muted);text-decoration:none}${sc} strong{font-family:var(--font-head)}`,
    });
  } else {
    for (let i = 0; i < count; i++) {
      const tinted = i === 1;
      opts.push({
        label: ["Text and photo", "Tinted band, three points", "Large statement"][i],
        note: ["Copy left, photo right.", "A tinted band with three short points in a row.", "One sentence, very large."][i],
        html:
          i === 2
            ? `<div class="in"><h2 data-reveal>${esc(s.name)}: [one specific sentence]</h2><p>${esc(s.purpose)}</p></div>`
            : tinted
              ? `<div class="in"><h2>${esc(s.name)}</h2><ol class="pts"><li><h3>[Point one]</h3><p>${esc(s.purpose)}</p></li><li><h3>[Point two]</h3><p>[Fact from the brief]</p></li><li><h3>[Point three]</h3><p>[Fact from the brief]</p></li></ol></div>`
              : `<div class="in grid"><div><h2>${esc(s.name)}</h2><p>${esc(s.purpose)}</p></div><div class="bl-img" role="img" aria-label="Photo for ${esc(s.name)}: real, specific" style="aspect-ratio:4/3"></div></div>`,
        css: `${wrap}${h2}${tinted ? `${sc}{background:var(--tint)}` : ""}${sc} .grid{display:grid;grid-template-columns:1fr 1fr;gap:calc(var(--gap)*2);align-items:center}${sc} .pts{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:var(--gap)}${sc} h3{font-family:var(--font-head);font-size:var(--fs-h3);margin:0 0 8px}@media (max-width:760px){${sc} .grid,${sc} .pts{grid-template-columns:1fr}}`,
      });
    }
  }
  return { options: opts };
}

export async function revise(p: Project, s: BuiltSection, ask: string): Promise<Out<typeof S.SectionRevision>> {
  await wait(DELAY);
  const cur = s.options[s.picked];
  let css = cur.css;
  const sc = `.s-${s.id}`;
  if (/bigger|larger|louder/i.test(ask)) css += `${sc} h1,${sc} h2{font-size:calc(var(--fs-display) * 1.15)}`;
  if (/tint|colou?r|warm/i.test(ask)) css += `${sc}{background:var(--tint)}`;
  if (/space|air|room/i.test(ask)) css += `${sc}{padding-block:calc(var(--pad-section) * 1.3)}`;
  return { reply: `Done (demo): applied "${ask}" where demo mode can. With Claude this rewrites the section properly.`, section: { ...cur, css } };
}

export async function critic(p: Project, round: number): Promise<Out<typeof S.CriticReport>> {
  await wait(DELAY);
  const score = Math.min(92, 74 + round * 7);
  const pass = score >= 85;
  return {
    score,
    verdict: pass ? "PASS" : "BLOCK",
    summary: pass ? "Follows the rulebook. Placeholders for photos and proof remain for the client." : "Close. A few slop tells and a missing objection line.",
    checks: [
      { rule: "rulebook", name: "Follows the rulebook", pass: true, note: "Only rulebook tokens used." },
      { rule: "S1", name: "Slop tells", pass, note: pass ? "None found." : "Equal card row in one section." },
      { rule: "C4", name: "Objection by the main button", pass: round > 1, note: round > 1 ? "Present." : "Missing in hero." },
      { rule: "C5", name: "No invented proof", pass: true, note: "Placeholders are marked." },
      { rule: "A2", name: "One H1 and alt text", pass: true, note: "OK." },
    ],
    fixes: pass ? [] : [{ sectionId: p.sections[0]?.id ?? "hero", rule: "C4", fix: "Put a one line answer to the main worry next to the main button." }],
  };
}

export async function launch(p: Project): Promise<Out<typeof S.LaunchPack>> {
  await wait(DELAY);
  const name = p.brand?.name ?? "Brand";
  const what = p.brand?.what ?? "";
  return {
    metaTitle: `${name}`.slice(0, 60),
    metaDescription: what.slice(0, 150),
    ogTitle: name,
    ogDescription: what.slice(0, 150),
    jsonLd: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name, description: what }),
    llmsTxt: `# ${name}\n\n> ${what}\n\n## Main action\n${p.brand?.action ?? ""}\n`,
    pageMarkdown: `# ${name}\n\n${what}\n`,
    faq: [{ q: `What is ${name}?`, a: what }],
  };
}

export async function photoPlan(slots: { key: string; label: string }[], uploads: { id: string; used: boolean }[]): Promise<Out<typeof S.PhotoPlan>> {
  await wait(DELAY);
  const free = uploads.filter((u) => !u.used);
  return {
    slots: slots.map((s, i) => ({
      slot: s.key,
      uploadId: free[i]?.id ?? "",
      stockQuery: s.label.replace(/^(photo|image)( for)?:?/i, "").split(/[,.:]/)[0].split(/\s+/).slice(0, 5).join(" "),
      shotPrompt: `Editorial photograph: ${s.label}. Soft daylight, natural shadows, 50mm lens, calm composition, no text or logos.`,
      refIds: uploads.slice(0, 1).map((u) => u.id),
    })),
  };
}
