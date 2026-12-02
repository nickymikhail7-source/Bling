import JSZip from "jszip";
import { getProject } from "@/lib/store";
import { pageHtml, pickedSections, photoLookup } from "@/lib/render";
import { photoBytes } from "@/lib/photos";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = await getProject(id);
  if (!p || !p.rulebook) return new Response("Not found", { status: 404 });
  const zip = new JSZip();
  // Copy every photo the page uses into img/ so the site works offline and off Bling.
  const used = new Set(Object.values(p.fills));
  const local = new Map<string, string>();
  const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
  await Promise.all(
    p.photos
      .filter((ph) => used.has(ph.id))
      .map(async (ph) => {
        const b = await photoBytes(p.id, ph);
        if (!b) return;
        const name = `img/${ph.id}.${EXT[b.type] ?? "jpg"}`;
        zip.file(name, b.bytes);
        local.set(ph.id, name);
      }),
  );
  const html = pageHtml({
    rulebook: p.rulebook,
    sliders: p.rulebook.sliders,
    sections: pickedSections(p.sections),
    title: p.plan?.siteTitle ?? p.brand?.name ?? "Site",
    launch: p.launch,
    photoFor: photoLookup(p.photos, p.fills, (id, url) => local.get(id) ?? url),
  });
  zip.file("index.html", html);
  if (p.launch) {
    zip.file("llms.txt", p.launch.llmsTxt);
    zip.file("index.md", p.launch.pageMarkdown);
  }
  zip.file("robots.txt", "User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n");
  zip.file("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>/</loc></url></urlset>\n`);
  const stock = p.photos.filter((ph) => ph.source === "pexels" && used.has(ph.id));
  const ai = p.photos.filter((ph) => ph.source === "ai" && used.has(ph.id));
  const credits: string[] = [];
  if (stock.length) credits.push("Stock photos from Pexels (https://www.pexels.com), free to use under the Pexels license.", "", ...stock.map((ph) => `${local.get(ph.id) ?? ph.url}: photo by ${ph.credit} ${ph.creditUrl ?? ""}`), "");
  if (ai.length) credits.push("AI photos made with Higgsfield (https://higgsfield.ai), cleared for commercial use.", "", ...ai.map((ph) => `${local.get(ph.id) ?? ph.url}: ${ph.prompt ?? ph.alt}`), "");
  if (credits.length) zip.file("photo-credits.txt", credits.join("\n"));
  const last = p.critic[p.critic.length - 1];
  zip.file(
    "handoff.md",
    [
      `# Designer handoff: ${p.brand?.name ?? ""}`,
      "",
      `Prompt: ${p.prompt}`,
      "",
      "## Picked options",
      ...p.sections.map((s) => `- ${s.name}: ${s.options[s.picked]?.label ?? "not built"}`),
      "",
      "## Critic",
      last ? `Round ${last.round}: ${last.score}/100 ${last.verdict}. ${last.summary}` : "Not run.",
      ...(last?.fixes ?? []).map((f) => `- [${f.rule}] ${f.sectionId}: ${f.fix}`),
      "",
      "## Open comments",
      ...p.comments.filter((c) => c.status === "open").map((c) => `- ${c.sectionId}: ${c.text}`),
      "",
      "## Left for the designer",
      `- Photos: ${p.photos.filter((ph) => ph.source === "upload" && used.has(ph.id)).length} from the client, ${ai.length} made with Higgsfield, ${stock.length} stock from Pexels. Check AI shots for product accuracy and swap stock for real brand photos where it matters; empty spots show their shot description.`,
      "- Replace any [bracketed] placeholder copy with real facts, quotes and numbers.",
    ].join("\n"),
  );
  const buf = await zip.generateAsync({ type: "uint8array" });
  const name = (p.brand?.name ?? "site").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new Response(buf as BodyInit, {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name}-bling.zip"` },
  });
}
