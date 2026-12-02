import { saveUpload } from "./photos";
import type { Photo } from "./project";

/*
 * AI photo shots from Higgsfield (https://docs.higgsfield.ai), built from the
 * brand's own uploads so the real product stays the real product.
 * Model: Marketing Studio Image (POST /marketing-studio/image), which takes up
 * to 16 ordered reference images. Jobs are async: submit, poll status_url,
 * then download images[0].url (Higgsfield keeps outputs only 7 days).
 * Key: HIGGSFIELD_API_KEY="<key id>:<key secret>" from console.higgsfield.ai.
 * HIGGSFIELD_API_KEY=demo makes fake shots for testing without spending credit.
 */

const BASE = "https://api.higgsfield.ai";
const RATIOS = ["1:1", "3:2", "2:3", "4:3", "3:4", "16:9", "9:16", "21:9"];

export function aiEnabled() {
  return !!process.env.HIGGSFIELD_API_KEY;
}
const fake = () => process.env.HIGGSFIELD_API_KEY === "demo";

export class HiggsfieldError extends Error {}

function headers() {
  return { Authorization: `Key ${process.env.HIGGSFIELD_API_KEY}`, "Content-Type": "application/json" };
}

async function hf(pathOrUrl: string, init?: RequestInit) {
  const r = await fetch(pathOrUrl.startsWith("http") ? pathOrUrl : BASE + pathOrUrl, { ...init, headers: { ...headers(), ...(init?.headers ?? {}) } });
  if (r.status === 401) throw new HiggsfieldError("The Higgsfield key was refused. Check HIGGSFIELD_API_KEY (key id and secret joined by a colon).");
  if (r.status === 402) throw new HiggsfieldError("The Higgsfield balance is empty. Top up at higgsfield.ai.");
  if (r.status === 429) throw new HiggsfieldError("Higgsfield is busy (too many shots at once). Try again in a minute.");
  if (!r.ok) throw new HiggsfieldError(`Higgsfield error ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

/** Nearest Higgsfield aspect ratio to a CSS ratio like "16/9". */
export function nearestRatio(css: string) {
  const [w, h] = css.split("/").map((x) => parseFloat(x));
  const want = w && h ? w / h : 4 / 3;
  let best = "4:3";
  let gap = Infinity;
  for (const r of RATIOS) {
    const [a, b] = r.split(":").map(Number);
    const d = Math.abs(Math.log(a / b / want));
    if (d < gap) [best, gap] = [r, d];
  }
  return best;
}

/** Puts one reference image on Higgsfield's CDN and returns its public URL. */
async function uploadRef(bytes: Uint8Array, type: string): Promise<string> {
  const u = (await hf("/files/generate-upload-url", { method: "POST", body: JSON.stringify({ content_type: type }) })) as {
    public_url: string;
    upload_url: string;
    upload_headers?: Record<string, string>;
  };
  const put = await fetch(u.upload_url, { method: "PUT", headers: u.upload_headers ?? { "Content-Type": type }, body: Buffer.from(bytes) });
  if (!put.ok) throw new HiggsfieldError(`Could not send your photo to Higgsfield (${put.status}).`);
  return u.public_url;
}

type Status = { status: string; images?: { url: string }[]; error?: string };

/**
 * Makes one photo for a spot. refs are the client's own product photos, first
 * one is the hero product. Returns a saved Photo with source "ai".
 */
export async function makeShot(opts: {
  projectId: string;
  prompt: string;
  ratio: string;
  alt: string;
  refs: { bytes: Uint8Array; type: string }[];
}): Promise<Photo> {
  const id = `ai${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const aspect = nearestRatio(opts.ratio);
  const [aw, ah] = aspect.split(":").map(Number);
  let out: { bytes: Uint8Array; type: string };
  if (fake()) {
    // Test mode: reuse the first reference, or a flat grey square.
    out = opts.refs[0] ?? { bytes: Buffer.from(GREY_PNG, "base64"), type: "image/png" };
    await new Promise((r) => setTimeout(r, 400));
  } else {
    const image_urls = await Promise.all(opts.refs.slice(0, 4).map((r) => uploadRef(r.bytes, r.type)));
    const sub = (await hf("/marketing-studio/image", {
      method: "POST",
      headers: { "Idempotency-Key": id },
      body: JSON.stringify({ prompt: opts.prompt.slice(0, 4900), image_urls, aspect_ratio: aspect, resolution: "2k", quality: "high" }),
    })) as { request_id: string; status_url?: string };
    const statusUrl = sub.status_url ?? `${BASE}/requests/${sub.request_id}/status`;
    const t0 = Date.now();
    let s: Status = { status: "queued" };
    for (let wait = 3000; Date.now() - t0 < 240_000; wait = Math.min(wait * 1.3, 10_000)) {
      await new Promise((r) => setTimeout(r, wait));
      s = (await hf(statusUrl)) as Status;
      if (["completed", "failed", "nsfw", "canceled"].includes(s.status)) break;
    }
    if (s.status === "nsfw") throw new HiggsfieldError("Higgsfield's safety check turned that shot down.");
    if (s.status !== "completed" || !s.images?.[0]?.url) throw new HiggsfieldError(s.error || `The Higgsfield shot did not finish (${s.status}).`);
    const r = await fetch(s.images[0].url);
    if (!r.ok) throw new HiggsfieldError("Could not download the Higgsfield shot.");
    out = { bytes: new Uint8Array(await r.arrayBuffer()), type: r.headers.get("content-type")?.split(";")[0] ?? "image/jpeg" };
  }
  const ext = out.type === "image/png" ? "png" : out.type === "image/webp" ? "webp" : "jpg";
  const url = await saveUpload(opts.projectId, `${id}.${ext}`, out.bytes, out.type);
  return { id, source: "ai", url, name: opts.alt, alt: opts.alt, width: aw * 400, height: ah * 400, credit: "Higgsfield", prompt: opts.prompt };
}

const GREY_PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8+/btfwAJYAPgKkJ7wQAAAABJRU5ErkJggg==";
