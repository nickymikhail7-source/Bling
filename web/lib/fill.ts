import type { Project, Photo } from "./project";
import { pickedSections, slotsOf, type Slot } from "./render";
import { findStock, photoBytes, stockEnabled } from "./photos";
import { planPhotos } from "./agents";
import { aiEnabled, makeShot, HiggsfieldError } from "./higgsfield";

function pageSlots(p: Project): Slot[] {
  return slotsOf(pickedSections(p.sections));
}

/**
 * Fills photo spots: the client's own uploads first (matched by Claude looking
 * at them). Spots still empty are queued for an AI shot from Higgsfield, built
 * from the client's product photos, when a Higgsfield key is set; otherwise
 * they get a licensed Pexels photo. Returns a one line summary for the client.
 */
export async function fillPhotos(p: Project): Promise<string> {
  const slots = pageSlots(p);
  const keys = new Set(slots.map((s) => s.key));
  for (const k of Object.keys(p.fills)) if (!keys.has(k)) delete p.fills[k];
  p.shotQueue = p.shotQueue.filter((k) => keys.has(k));
  const byId = new Map(p.photos.map((x) => [x.id, x]));
  const placed = new Set(Object.values(p.fills));
  const hasFree = p.photos.some((x) => x.source === "upload" && !placed.has(x.id));
  // Real photos beat stock and AI, so new uploads can replace those.
  const targets = slots.filter((s) => {
    const f = byId.get(p.fills[s.key] ?? "");
    return !f || (f.source !== "upload" && hasFree);
  });
  if (!slots.length) return "This page has no photo spots.";
  if (!targets.length) return "Every photo spot is already filled.";
  const targetKeys = new Set(targets.map((s) => s.key));
  const usedElsewhere = new Set(Object.entries(p.fills).filter(([k]) => !targetKeys.has(k)).map(([, v]) => v));

  const uploads = (
    await Promise.all(
      p.photos
        .filter((x) => x.source === "upload")
        .slice(0, 12)
        .map(async (u) => {
          const b = await photoBytes(p.id, u);
          return b ? { id: u.id, name: u.name, used: usedElsewhere.has(u.id), ...b } : null;
        }),
    )
  ).filter((x): x is NonNullable<typeof x> => !!x);

  const names = new Map(p.sections.map((s) => [s.id, s.name]));
  const plan = await planPhotos(
    p,
    targets.map((s) => ({ key: s.key, section: names.get(s.sectionId) ?? s.sectionId, label: s.label, ratio: s.ratio })),
    uploads,
  );

  let yours = 0;
  let stock = 0;
  const free = new Set(uploads.filter((u) => !u.used).map((u) => u.id));
  const all = new Set(uploads.map((u) => u.id));
  for (const s of targets) delete p.fills[s.key];
  for (const e of plan.slots) {
    if (!targetKeys.has(e.slot)) continue;
    p.shots[e.slot] = { prompt: e.shotPrompt, refs: e.refIds.filter((r) => all.has(r)).slice(0, 3), query: e.stockQuery };
    if (e.uploadId && free.has(e.uploadId)) {
      p.fills[e.slot] = e.uploadId;
      free.delete(e.uploadId);
      yours++;
    }
  }
  const open = targets.filter((s) => !p.fills[s.key]);
  let queued = 0;
  if (aiEnabled()) {
    for (const s of open) if (!p.shotQueue.includes(s.key)) p.shotQueue.push(s.key);
    queued = open.length;
  } else if (stockEnabled()) {
    stock = await stockFill(p, open.map((s) => s.key));
  }
  dropUnused(p);
  const empty = slots.filter((s) => !p.fills[s.key]).length - queued;
  const parts = [];
  if (yours) parts.push(`placed ${yours} of your photo${yours > 1 ? "s" : ""}`);
  if (stock) parts.push(`added ${stock} stock photo${stock > 1 ? "s" : ""} from Pexels`);
  let msg = parts.length ? `I ${parts.join(" and ")}.` : "";
  if (queued) msg += ` Now making ${queued} photo${queued > 1 ? "s" : ""} with Higgsfield${uploads.length ? ", using your product photos as the reference" : ""}. Each takes about a minute.`;
  if (empty > 0) msg += stockEnabled() || aiEnabled() ? ` ${empty} spot${empty > 1 ? "s" : ""} still need a photo: upload one in the Photos panel.` : ` ${empty} spot${empty > 1 ? "s" : ""} still need a photo. Upload yours, or add a Higgsfield or Pexels key to fill them.`;
  return msg.trim() || "No photos were placed.";
}

/** Fills the given spots with Pexels photos. Returns how many it filled. */
async function stockFill(p: Project, slotKeys: string[]): Promise<number> {
  const slots = pageSlots(p);
  const skip = new Set(Object.values(p.fills));
  let n = 0;
  for (const key of slotKeys) {
    const s = slots.find((x) => x.key === key);
    if (!s || p.fills[key]) continue;
    const query = p.shots[key]?.query || s.label;
    const ph = await findStock(query, s.ratio, skip);
    if (!ph) continue;
    ph.query = query;
    if (!p.photos.some((x) => x.id === ph.id)) p.photos.push(ph);
    p.fills[key] = ph.id;
    skip.add(ph.id);
    n++;
  }
  return n;
}

/** Drops stock and AI photos that no spot uses any more. Uploads always stay. */
function dropUnused(p: Project) {
  const live = new Set(Object.values(p.fills));
  p.photos = p.photos.filter((x) => x.source === "upload" || live.has(x.id));
}

/**
 * Makes one AI shot with Higgsfield for a spot (from the queue, or when the
 * client asks for a new one). Falls back to stock if Higgsfield fails.
 * Returns a chat line, or null when there is nothing worth saying.
 */
export async function aiShot(p: Project, slotKey: string): Promise<string | null> {
  p.shotQueue = p.shotQueue.filter((k) => k !== slotKey);
  const slot = pageSlots(p).find((s) => s.key === slotKey);
  if (!slot) return null;
  if (!aiEnabled()) return "Add a Higgsfield key to make AI photos.";
  const name = p.sections.find((s) => s.id === slot.sectionId)?.name ?? "this";
  const shot = p.shots[slotKey] ?? { prompt: `Editorial photograph for a ${p.brand?.name ?? "brand"} website: ${slot.label}. Natural light, no text or logos.`, refs: [], query: slot.label };
  const refs = (
    await Promise.all(
      shot.refs.map((id) => p.photos.find((x) => x.id === id && x.source === "upload")).filter((x): x is Photo => !!x).map((u) => photoBytes(p.id, u)),
    )
  ).filter((x): x is NonNullable<typeof x> => !!x);
  try {
    const ph = await makeShot({ projectId: p.id, prompt: shot.prompt, ratio: slot.ratio, alt: slot.label, refs });
    p.photos.push(ph);
    p.fills[slotKey] = ph.id;
    dropUnused(p);
    return p.shotQueue.length ? null : "Your Higgsfield photos are in. Swap any of them in the Photos panel.";
  } catch (e) {
    if (!(e instanceof HiggsfieldError)) throw e;
    // A bad key or empty balance will fail every shot, so stop the queue.
    const fatal = /refused|balance/.test(e.message);
    const keysLeft = fatal ? [slotKey, ...p.shotQueue] : [slotKey];
    if (fatal) p.shotQueue = [];
    const n = stockEnabled() && !p.fills[slotKey] ? await stockFill(p, keysLeft) : 0;
    dropUnused(p);
    return `${e.message}${n ? ` I used ${n === 1 ? "a stock photo" : `${n} stock photos`} for the ${fatal ? "remaining spots" : name + " spot"} instead.` : ` The ${name} photo spot is still empty.`}`;
  }
}

/** Swaps one spot's stock photo for the next search result. */
export async function anotherStock(p: Project, slotKey: string): Promise<string> {
  const slot = pageSlots(p).find((s) => s.key === slotKey);
  if (!slot) throw new Error("That photo spot is gone.");
  if (!stockEnabled()) return "Add a Pexels key to use stock photos.";
  const cur: Photo | undefined = p.photos.find((x) => x.id === p.fills[slotKey]);
  const query = cur?.query || p.shots[slotKey]?.query || slot.label;
  const skip = new Set([...Object.values(p.fills), ...p.photos.filter((x) => x.source === "pexels").map((x) => x.id)]);
  let ph = await findStock(query, slot.ratio, skip, 1);
  if (!ph) ph = await findStock(query, slot.ratio, skip, 2);
  if (!ph) return "No other stock photo found for that spot. Try uploading one.";
  ph.query = query;
  p.photos.push(ph);
  p.fills[slotKey] = ph.id;
  dropUnused(p);
  return "Swapped in another stock photo.";
}
