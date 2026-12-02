import { promises as fs } from "fs";
import path from "path";
import { supa } from "./store";
import type { Photo } from "./project";

/*
 * Photos for client sites: the brand's own uploads, plus licensed stock from
 * Pexels (https://www.pexels.com/api/) for any spot still empty.
 * Uploads go to Supabase Storage (bucket "photos") when configured, else web/.data/uploads.
 */

const DIR = path.join(process.cwd(), ".data", "uploads");
const BUCKET = "photos";
export const MAX_UPLOAD = 8 * 1024 * 1024;
export const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export const safeName = (n: string) => /^[a-z0-9]{6,40}\.(jpg|png|webp)$/.test(n);

export async function saveUpload(projectId: string, file: string, bytes: Uint8Array, type: string): Promise<string> {
  const s = supa();
  if (s) {
    const key = `${projectId}/${file}`;
    const { error } = await s.storage.from(BUCKET).upload(key, bytes, { contentType: type, upsert: true });
    if (error) throw new Error(`Photo upload failed: ${error.message}`);
    return s.storage.from(BUCKET).getPublicUrl(key).data.publicUrl;
  }
  await fs.mkdir(path.join(DIR, projectId), { recursive: true });
  await fs.writeFile(path.join(DIR, projectId, file), bytes);
  return `/api/projects/${projectId}/photos/${file}`;
}

export async function readLocalUpload(projectId: string, file: string): Promise<Buffer | null> {
  if (!safeName(file)) return null;
  try {
    return await fs.readFile(path.join(DIR, projectId, file));
  } catch {
    return null;
  }
}

/** Bytes of any photo (local upload, Supabase or Pexels), for Claude and for the zip export. */
export async function photoBytes(projectId: string, ph: Photo): Promise<{ bytes: Uint8Array; type: string } | null> {
  const local = ph.url.match(/^\/api\/projects\/[a-z0-9]+\/photos\/([a-z0-9.]+)$/);
  if (local) {
    const b = await readLocalUpload(projectId, local[1]);
    const ext = local[1].split(".").pop()!;
    return b ? { bytes: new Uint8Array(b), type: ext === "jpg" ? "image/jpeg" : `image/${ext}` } : null;
  }
  try {
    const r = await fetch(ph.url);
    if (!r.ok) return null;
    return { bytes: new Uint8Array(await r.arrayBuffer()), type: r.headers.get("content-type")?.split(";")[0] ?? "image/jpeg" };
  } catch {
    return null;
  }
}

/* ---- Pexels stock ---- */

export function stockEnabled() {
  return !!process.env.PEXELS_API_KEY;
}

type PexelsPhoto = {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  alt: string;
  src: { large2x: string; large: string; landscape: string; portrait: string };
};

function orientation(ratio: string): "landscape" | "portrait" | "square" {
  const [w, h] = ratio.split("/").map((x) => parseFloat(x));
  if (!w || !h) return "landscape";
  const r = w / h;
  return r > 1.15 ? "landscape" : r < 0.87 ? "portrait" : "square";
}

/** Finds a stock photo for a slot, skipping ones already used on the page. */
export async function findStock(query: string, ratio: string, skip: Set<string>, page = 1): Promise<Photo | null> {
  if (!stockEnabled() || !query.trim()) return null;
  const u = new URL("https://api.pexels.com/v1/search");
  u.searchParams.set("query", query.slice(0, 80));
  u.searchParams.set("per_page", "15");
  u.searchParams.set("page", String(page));
  u.searchParams.set("orientation", orientation(ratio));
  const r = await fetch(u, { headers: { Authorization: process.env.PEXELS_API_KEY! } });
  if (r.status === 401 || r.status === 403) throw new Error("The Pexels key was refused. Check PEXELS_API_KEY.");
  if (!r.ok) return null;
  const d = (await r.json()) as { photos?: PexelsPhoto[] };
  const hit = (d.photos ?? []).find((x) => !skip.has(`pexels-${x.id}`));
  if (!hit) return null;
  return {
    id: `pexels-${hit.id}`,
    source: "pexels",
    url: hit.src.large2x || hit.src.large,
    name: hit.alt || query,
    alt: hit.alt || query,
    width: hit.width,
    height: hit.height,
    credit: hit.photographer,
    creditUrl: hit.url,
    query,
  };
}
