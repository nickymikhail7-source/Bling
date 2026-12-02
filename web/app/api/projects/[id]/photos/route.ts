import { NextResponse } from "next/server";
import { getProject, saveProject, newId } from "@/lib/store";
import { saveUpload, MAX_UPLOAD, TYPES } from "@/lib/photos";

export const maxDuration = 60;

/** Upload the brand's own photos (multipart field "files"). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = await getProject(id);
  if (!p) return NextResponse.json({ error: { code: "not_found", message: "No project with that link." } }, { status: 404 });
  const form = await req.formData().catch(() => null);
  const files = (form?.getAll("files") ?? []).filter((f): f is File => typeof f !== "string");
  if (!files.length) return NextResponse.json({ error: { code: "bad_request", message: "No photos received." } }, { status: 400 });
  if (p.photos.filter((x) => x.source === "upload").length + files.length > 40)
    return NextResponse.json({ error: { code: "bad_request", message: "That's more than 40 photos for one site." } }, { status: 400 });
  const skipped: string[] = [];
  for (const f of files.slice(0, 20)) {
    const ext = TYPES[f.type];
    if (!ext || f.size > MAX_UPLOAD) {
      skipped.push(f.name);
      continue;
    }
    const pid = newId();
    const url = await saveUpload(p.id, `${pid}.${ext}`, new Uint8Array(await f.arrayBuffer()), f.type);
    const dims = String(form?.get(`dims:${f.name}`) ?? "").split("x").map(Number);
    p.photos.push({
      id: pid,
      source: "upload",
      url,
      name: f.name.slice(0, 120),
      alt: f.name.replace(/\.[a-z]+$/i, "").replace(/[-_]+/g, " ").slice(0, 120),
      width: dims[0] || 0,
      height: dims[1] || 0,
    });
  }
  p.chat.push({ from: "you", text: `Uploaded ${files.length - skipped.length} photo${files.length - skipped.length === 1 ? "" : "s"}.`, at: new Date().toISOString() });
  if (skipped.length) p.chat.push({ from: "bling", text: `I skipped ${skipped.join(", ")}: use JPG, PNG or WebP under 8 MB.`, at: new Date().toISOString() });
  await saveProject(p);
  return NextResponse.json({ project: p });
}
