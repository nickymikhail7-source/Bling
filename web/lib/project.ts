import type {
  BrandT,
  QuestionT,
  CompetitorT,
  RulebookT,
  PagePlanT,
  SectionCodeT,
  CriticReportT,
  LaunchPackT,
} from "./schemas";

export const STAGES = ["start", "interview", "competitors", "rulebook", "build", "review", "launch"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABEL: Record<Stage, string> = {
  start: "Start",
  interview: "Interview",
  competitors: "Competitors",
  rulebook: "Rulebook",
  build: "Build",
  review: "Review",
  launch: "Launch",
};

export type ChatMsg = { from: "bling" | "you"; text: string; at: string };

export type BuiltSection = {
  id: string;
  name: string;
  purpose: string;
  key: boolean;
  options: SectionCodeT[];
  picked: number;
};

export type Comment = {
  id: string;
  sectionId: string;
  target: string;
  text: string;
  status: "open" | "done";
  at: string;
};

export type Photo = {
  id: string;
  source: "upload" | "pexels" | "ai";
  url: string;
  name: string;
  alt: string;
  width: number;
  height: number;
  credit?: string;
  creditUrl?: string;
  query?: string;
  /** AI shots: the prompt Higgsfield was given. */
  prompt?: string;
};

/** Claude's photo direction for one spot. refs are upload ids that show the real product. */
export type Shot = { prompt: string; refs: string[]; query: string };

export type CriticRound = CriticReportT & { round: number; at: string };

export type Project = {
  id: string;
  createdAt: string;
  updatedAt: string;
  stage: Stage;
  mode: "live" | "demo";
  prompt: string;
  brand: BrandT | null;
  questions: QuestionT[];
  answers: Record<string, string>;
  interviewRounds: number;
  interviewDone: boolean;
  competitors: CompetitorT[];
  everyoneDoes: string;
  whiteSpace: string;
  competitorsConfirmed: boolean;
  rulebook: RulebookT | null;
  rulebookApproved: boolean;
  plan: PagePlanT | null;
  sections: BuiltSection[];
  comments: Comment[];
  critic: CriticRound[];
  handoff: "none" | "designer";
  launch: LaunchPackT | null;
  launched: boolean;
  chat: ChatMsg[];
  photos: Photo[];
  /** slot key "sectionId:index" -> photo id */
  fills: Record<string, string>;
  photosAuto: boolean;
  /** slot key -> Claude's shot direction */
  shots: Record<string, Shot>;
  /** spots waiting for an AI shot, made one per request */
  shotQueue: string[];
  /** which photo services this server has keys for (set on load, not saved) */
  tools?: { ai: boolean; stock: boolean };
};

export function newProject(id: string, prompt: string, mode: "live" | "demo"): Project {
  const now = new Date().toISOString();
  return {
    id,
    createdAt: now,
    updatedAt: now,
    stage: "interview",
    mode,
    prompt,
    brand: null,
    questions: [],
    answers: {},
    interviewRounds: 0,
    interviewDone: false,
    competitors: [],
    everyoneDoes: "",
    whiteSpace: "",
    competitorsConfirmed: false,
    rulebook: null,
    rulebookApproved: false,
    plan: null,
    sections: [],
    comments: [],
    critic: [],
    handoff: "none",
    launch: null,
    launched: false,
    chat: [{ from: "you", text: prompt, at: now }],
    photos: [],
    fills: {},
    photosAuto: false,
    shots: {},
    shotQueue: [],
  };
}

export function briefText(p: Project): string {
  const b = p.brand;
  const lines = [
    `Founder's own words: ${p.prompt}`,
    b ? `Brand: ${b.name}${b.nameIsGuess ? " (working name, a guess)" : ""}` : "",
    b ? `What they sell: ${b.what}` : "",
    b ? `Main action: ${b.action}` : "",
    b ? `Market: ${b.where}` : "",
    b ? `Business: ${b.model}, ${b.vertical}` : "",
    b?.url ? `Current site: ${b.url}` : "",
    "",
    "Interview answers:",
    ...p.questions.map((q) => `- ${q.question} -> ${p.answers[q.id] ?? "(not answered)"}`),
  ];
  return lines.filter((l) => l !== undefined).join("\n");
}

export function competitorText(p: Project): string {
  if (!p.competitors.length) return "No competitors confirmed.";
  return [
    ...p.competitors.map((c) => `- ${c.name} (${c.url}): claims ${c.claims}; looks ${c.looks}`),
    `Everyone does: ${p.everyoneDoes}`,
    `White space: ${p.whiteSpace}`,
  ].join("\n");
}

export function rulebookText(r: RulebookT): string {
  return JSON.stringify(r, null, 2);
}

/** Fill in fields added after a project was first saved. */
export function normalize(p: Project): Project {
  p.photos ??= [];
  p.fills ??= {};
  p.photosAuto ??= false;
  p.shots ??= {};
  p.shotQueue ??= [];
  return p;
}
