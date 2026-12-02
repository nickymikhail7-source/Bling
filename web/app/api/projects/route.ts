import { NextResponse } from "next/server";
import { newProject } from "@/lib/project";
import { getProject, listProjects, newId, saveProject } from "@/lib/store";
import { isDemo } from "@/lib/ai";

export async function GET() {
  return NextResponse.json({ projects: await listProjects(), demo: isDemo() });
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { prompt?: string };
  const prompt = String(body.prompt ?? "").trim().slice(0, 4000);
  if (prompt.length < 12) return NextResponse.json({ error: { code: "short", message: "Tell Bling a little more about the brand." } }, { status: 400 });
  let id = newId();
  while (await getProject(id)) id = newId();
  const p = await saveProject(newProject(id, prompt, isDemo() ? "demo" : "live"));
  return NextResponse.json({ project: p });
}
