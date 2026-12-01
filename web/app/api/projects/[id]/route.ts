import { NextResponse } from "next/server";
import { getProject } from "@/lib/store";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = await getProject(id);
  if (!p) return NextResponse.json({ error: { code: "not_found", message: "No project with that link." } }, { status: 404 });
  return NextResponse.json({ project: p });
}
