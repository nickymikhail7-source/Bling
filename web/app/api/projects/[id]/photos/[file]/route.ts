import { readLocalUpload } from "@/lib/photos";

const TYPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

export async function GET(_req: Request, ctx: { params: Promise<{ id: string; file: string }> }) {
  const { id, file } = await ctx.params;
  if (!/^[a-z0-9]{8,32}$/.test(id)) return new Response("Not found", { status: 404 });
  const b = await readLocalUpload(id, file);
  if (!b) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(b), { headers: { "Content-Type": TYPE[file.split(".").pop()!] ?? "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable" } });
}
