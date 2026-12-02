import { NextResponse } from "next/server";
import { z } from "zod";
import { getProject, saveProject } from "@/lib/store";
import { BlingAIError } from "@/lib/ai";
import * as A from "@/lib/agents";
import { Competitor } from "@/lib/schemas";
import type { Project, ChatMsg } from "@/lib/project";
import { pageHtml, pageText, pickedSections, photoLookup } from "@/lib/render";
import { fillPhotos, anotherStock, aiShot } from "@/lib/fill";

// Each action is one short step (one Claude call at most), so a run never hangs.
export const maxDuration = 300;

const Action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start") }),
  z.object({ action: z.literal("answer"), questionId: z.string(), answer: z.string().max(2000) }),
  z.object({ action: z.literal("more_questions") }),
  z.object({ action: z.literal("competitors") }),
  z.object({ action: z.literal("competitors_set"), competitors: z.array(Competitor) }),
  z.object({ action: z.literal("competitors_confirm") }),
  z.object({ action: z.literal("rulebook"), change: z.string().max(1000).optional() }),
  z.object({ action: z.literal("sliders"), sliders: z.object({ type: z.number(), colour: z.number(), motion: z.number(), density: z.number() }) }),
  z.object({ action: z.literal("approve_rulebook") }),
  z.object({ action: z.literal("section"), sectionId: z.string() }),
  z.object({ action: z.literal("pick"), sectionId: z.string(), index: z.number().int() }),
  z.object({ action: z.literal("revise"), sectionId: z.string(), ask: z.string().max(2000), commentIds: z.array(z.string()).optional() }),
  z.object({ action: z.literal("to_review") }),
  z.object({ action: z.literal("comment"), sectionId: z.string(), target: z.string().max(200), text: z.string().max(1000) }),
  z.object({ action: z.literal("critic") }),
  z.object({ action: z.literal("handoff") }),
  z.object({ action: z.literal("to_launch") }),
  z.object({ action: z.literal("go_live") }),
  z.object({ action: z.literal("fill_photos") }),
  z.object({ action: z.literal("set_fill"), slot: z.string(), photoId: z.string().nullable() }),
  z.object({ action: z.literal("stock_next"), slot: z.string() }),
  z.object({ action: z.literal("ai_photo"), slot: z.string() }),
  z.object({ action: z.literal("remove_photo"), photoId: z.string() }),
  z.object({ action: z.literal("goto"), stage: z.enum(["interview", "competitors", "rulebook", "build", "review", "launch"]) }),
]);

const say = (p: Project, text: string, from: ChatMsg["from"] = "bling") => p.chat.push({ from, text, at: new Date().toISOString() });

function bad(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status });
}

function sectionOr404(p: Project, id: string) {
  const s = p.sections.find((x) => x.id === id);
  if (!s) throw new BlingAIError("api", `No section ${id}`);
  return s;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = await getProject(id);
  if (!p) return bad("not_found", "No project with that link.", 404);
  const parsed = Action.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad("bad_request", parsed.error.issues[0]?.message ?? "Bad request");
  const a = parsed.data;

  try {
    switch (a.action) {
      case "start": {
        if (p.brand) break; // already started; idempotent
        const r = await A.leadStartInterview(p.prompt);
        p.brand = r.brand;
        p.questions = r.questions.slice(0, 6);
        p.interviewRounds = 1;
        say(p, r.reply);
        break;
      }
      case "answer": {
        const q = p.questions.find((x) => x.id === a.questionId);
        if (!q) return bad("bad_request", "Unknown question");
        p.answers[q.id] = a.answer.trim();
        say(p, a.answer.trim(), "you");
        break;
      }
      case "more_questions": {
        const r = p.interviewRounds >= 3 ? { reply: "That's everything I need.", questions: [] } : await A.leadMoreQuestions(p);
        const known = new Set(p.questions.map((x) => x.id));
        const fresh = r.questions.filter((x) => !known.has(x.id)).slice(0, 5);
        p.questions.push(...fresh);
        p.interviewRounds += 1;
        if (!fresh.length) {
          p.interviewDone = true;
          p.stage = "competitors";
          say(p, `${r.reply} Next I'll look at who you compete with.`.trim());
        } else say(p, r.reply);
        break;
      }
      case "competitors": {
        const r = await A.researchCompetitors(p);
        p.competitors = r.competitors.slice(0, 6);
        p.everyoneDoes = r.everyoneDoes;
        p.whiteSpace = r.whiteSpace;
        p.competitorsConfirmed = false;
        say(p, r.reply);
        break;
      }
      case "competitors_set":
        p.competitors = a.competitors.slice(0, 8);
        break;
      case "competitors_confirm":
        p.competitorsConfirmed = true;
        p.stage = "rulebook";
        say(p, `Confirmed ${p.competitors.length} competitors. Writing your brand rulebook.`);
        break;
      case "rulebook": {
        if (a.change) say(p, a.change, "you");
        const r = await A.brandRulebook(p, a.change);
        // Keep the client's slider positions when they asked for a wording or colour change.
        if (p.rulebook && a.change) r.sliders = { ...p.rulebook.sliders, ...diffSliders(p.rulebook.sliders, r.sliders) };
        p.rulebook = r;
        p.rulebookApproved = false;
        say(p, r.reply);
        break;
      }
      case "sliders":
        if (!p.rulebook) return bad("bad_request", "No rulebook yet");
        p.rulebook.sliders = a.sliders;
        break;
      case "approve_rulebook": {
        if (!p.rulebook) return bad("bad_request", "No rulebook yet");
        p.rulebookApproved = true;
        say(p, "Rulebook approved.", "you");
        const plan = await A.leadPagePlan(p);
        p.plan = plan;
        const seen = new Set<string>();
        p.sections = plan.sections
          .map((s) => ({ ...s, id: s.id.toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 24) || "section" }))
          .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)))
          .map((s, i) => ({ id: s.id, name: s.name, purpose: s.purpose, key: i === 0 || s.key, options: [], picked: 0 }));
        p.stage = "build";
        say(p, plan.reply);
        break;
      }
      case "section": {
        const s = sectionOr404(p, a.sectionId);
        const r = await A.designSection(p, s.id);
        s.options = r.options.slice(0, s.key ? 3 : 1);
        s.picked = 0;
        break;
      }
      case "pick": {
        const s = sectionOr404(p, a.sectionId);
        s.picked = Math.max(0, Math.min(a.index, s.options.length - 1));
        break;
      }
      case "revise": {
        const s = sectionOr404(p, a.sectionId);
        if (!s.options.length) return bad("bad_request", "Section not built yet");
        if (!a.commentIds) say(p, `${s.name}: ${a.ask}`, "you");
        const r = await A.reviseSection(p, s.id, a.ask);
        s.options[s.picked] = r.section;
        for (const c of p.comments) if (a.commentIds?.includes(c.id)) c.status = "done";
        say(p, `${s.name}: ${r.reply}`);
        break;
      }
      case "to_review":
        if (p.sections.some((s) => !s.options.length)) return bad("bad_request", "Some sections are still building");
        p.stage = "review";
        say(p, "Click anything on the page to comment on it. When you're ready, run the Critic.");
        break;
      case "comment": {
        const s = sectionOr404(p, a.sectionId);
        p.comments.push({ id: Math.random().toString(36).slice(2, 10), sectionId: s.id, target: a.target, text: a.text.trim(), status: "open", at: new Date().toISOString() });
        break;
      }
      case "critic": {
        if (!p.rulebook) return bad("bad_request", "No rulebook yet");
        const round = p.critic.length + 1;
        if (round > 3) return bad("bad_request", "The Critic has run 3 rounds. The open list goes to a designer.");
        const html = pageHtml({ rulebook: p.rulebook, sliders: p.rulebook.sliders, sections: pickedSections(p.sections), title: p.plan?.siteTitle ?? "", photoFor: photoLookup(p.photos, p.fills) });
        const r = await A.critic(p, html, round);
        r.fixes = r.fixes.filter((f) => p.sections.some((s) => s.id === f.sectionId));
        p.critic.push({ ...r, round, at: new Date().toISOString() });
        say(p, `Critic round ${round} of 3: ${r.score}/100, ${r.verdict === "PASS" ? "pass" : "blocked"}. ${r.summary}`);
        break;
      }
      case "handoff":
        p.handoff = "designer";
        say(p, "The Critic's open list is with a Bling designer. You can still launch now and they'll finish the last details.");
        break;
      case "to_launch": {
        if (!p.rulebook) return bad("bad_request", "No rulebook yet");
        const html = pageHtml({ rulebook: p.rulebook, sliders: p.rulebook.sliders, sections: pickedSections(p.sections), title: p.plan?.siteTitle ?? "", photoFor: photoLookup(p.photos, p.fills) });
        p.launch = await A.launchPack(p, pageText(html).slice(0, 20000));
        p.stage = "launch";
        say(p, "Your launch pack is ready: page title, description, schema, llms.txt and FAQ. Check the list and download your site.");
        break;
      }
      case "go_live":
        p.launched = true;
        say(p, "Approved. Download your site below. One click hosting and custom domains come next.");
        break;
      case "fill_photos": {
        p.photosAuto = true;
        say(p, await fillPhotos(p));
        break;
      }
      case "set_fill":
        if (a.photoId && !p.photos.some((x) => x.id === a.photoId)) return bad("bad_request", "Unknown photo");
        if (a.photoId) p.fills[a.slot] = a.photoId;
        else delete p.fills[a.slot];
        p.shotQueue = p.shotQueue.filter((k) => k !== a.slot);
        break;
      case "stock_next":
        say(p, await anotherStock(p, a.slot));
        break;
      case "ai_photo": {
        const m = await aiShot(p, a.slot);
        if (m) say(p, m);
        break;
      }
      case "remove_photo":
        p.photos = p.photos.filter((x) => x.id !== a.photoId);
        for (const [k, v] of Object.entries(p.fills)) if (v === a.photoId) delete p.fills[k];
        break;
      case "goto":
        p.stage = a.stage;
        break;
    }
  } catch (e) {
    if (e instanceof BlingAIError) {
      return bad(e.code, e.message, e.code === "rate_limited" ? 429 : 502);
    }
    console.error(e);
    if (e instanceof Error && /Pexels/.test(e.message)) return bad("stock", e.message, 502);
    return bad("server", e instanceof Error ? e.message : "Something went wrong", 500);
  }

  await saveProject(p);
  return NextResponse.json({ project: p });
}

function diffSliders(before: Record<string, number>, after: Record<string, number>) {
  const out: Record<string, number> = {};
  for (const k of Object.keys(after)) if (after[k] !== before[k]) out[k] = after[k];
  return out;
}
