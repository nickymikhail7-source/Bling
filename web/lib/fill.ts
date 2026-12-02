import type { Project, Photo } from "./project";
import { pickedSections, slotsOf, type Slot } from "./render";
import { findStock, photoBytes, stockEnabled } from "./photos";
import { planPhotos } from "./agents";

function pageSlots(p: Project): Slot[] {
  return slotsOf(pickedSections(p.sections));
}

/**
 * Fills photo spots: the client's own uploads first (matched by Claude looking
 * at them), then a licensed Pexels photo for every spot still empty.
 * Returns a one line summary for the client.
 */
export async function fillPhotos(p: Project): Promise<string> {
  const slots = pageSlots(p);
  const keys = new Set(slots.map((s) => s.key));
  for (const k of Object.keys(p.fills)) if (!keys.has(k)) delete p.fills[k];
  const byId = new Map(p.photos.map((x) => [x.id, x]));
  const usedIds = new Set(Object.values(p.fills));
  const freeUploads = p.photos.filter((x) => x.source === "upload" && !usedIds.has(x.id)).slice(0, 12);
  const targets = slots.filter((s) => {
    const f = byId.get(p.fills[s.key] ?? "");
    return !f || (f.source === "pexels" && freeUploads.length > 0);
  });
  if (!slots.length) return "This page has no photo spots.";
  if (!targets.length) return "Every photo spot is already filled.";

  const uploads = (
    await Promise.all(
      freeUploads.map(async (u) => {
        const b = await photoBytes(p.id, u);
        return b ? { id: u.id, name: u.name, ...b } : null;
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
  const free = new Set(uploads.map((u) => u.id));
  const queries = new Map<string, string>();
  for (const e of plan.slots) {
    if (!keys.has(e.slot)) continue;
    queries.set(e.slot, e.stockQuery);
    if (e.uploadId && free.has(e.uploadId)) {
      p.fills[e.slot] = e.uploadId;
      free.delete(e.uploadId);
      yours++;
    }
  }
  if (stockEnabled()) {
    const skip = new Set(Object.values(p.fills));
    for (const s of targets) {
      if (p.fills[s.key]) continue;
      const ph = await findStock(queries.get(s.key) || s.label, s.ratio, skip);
      if (!ph) continue;
      if (!p.photos.some((x) => x.id === ph.id)) p.photos.push(ph);
      p.fills[s.key] = ph.id;
      skip.add(ph.id);
      stock++;
    }
  }
  // Remember the search for each spot so "Another photo" can use it.
  for (const s of slots) {
    const ph = p.photos.find((x) => x.id === p.fills[s.key]);
    if (ph && ph.source === "pexels" && queries.get(s.key)) ph.query = queries.get(s.key);
  }
  const empty = slots.filter((s) => !p.fills[s.key]).length;
  const parts = [];
  if (yours) parts.push(`placed ${yours} of your photo${yours > 1 ? "s" : ""}`);
  if (stock) parts.push(`added ${stock} stock photo${stock > 1 ? "s" : ""} from Pexels`);
  let msg = parts.length ? `I ${parts.join(" and ")}.` : "No photos were placed.";
  if (empty) msg += stockEnabled() ? ` ${empty} spot${empty > 1 ? "s" : ""} still need a photo: upload one in the Photos panel.` : ` ${empty} spot${empty > 1 ? "s" : ""} still need a photo. Upload yours, or add a Pexels key to fill them with stock.`;
  return msg;
}

/** Swaps one spot's stock photo for the next search result. */
export async function anotherStock(p: Project, slotKey: string): Promise<string> {
  const slot = pageSlots(p).find((s) => s.key === slotKey);
  if (!slot) throw new Error("That photo spot is gone.");
  if (!stockEnabled()) return "Add a Pexels key to use stock photos.";
  const cur: Photo | undefined = p.photos.find((x) => x.id === p.fills[slotKey]);
  const query = cur?.query || slot.label;
  const skip = new Set([...Object.values(p.fills), ...p.photos.filter((x) => x.source === "pexels").map((x) => x.id)]);
  let ph = await findStock(query, slot.ratio, skip, 1);
  if (!ph) ph = await findStock(query, slot.ratio, skip, 2);
  if (!ph) return "No other stock photo found for that spot. Try uploading one.";
  ph.query = query;
  p.photos.push(ph);
  p.fills[slotKey] = ph.id;
  // Drop stock photos no spot uses any more.
  const live = new Set(Object.values(p.fills));
  p.photos = p.photos.filter((x) => x.source === "upload" || live.has(x.id));
  return "Swapped in another stock photo.";
}
