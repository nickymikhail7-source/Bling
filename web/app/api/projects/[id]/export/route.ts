import JSZip from "jszip";
import { getProject } from "@/lib/store";
import { pageHtml, pickedSections } from "@/lib/render";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const p = await getProject(id);
  if (!p || !p.rulebook) return new Response("Not found", { status: 404 });
  const html = pageHtml({
    rulebook: p.rulebook,
    sliders: p.rulebook.sliders,
    sections: pickedSections(p.sections),
    title: p.plan?.siteTitle ?? p.brand?.name ?? "Site",
    launch: p.launch,
  });
  const zip = new JSZip();
  zip.file("index.html", html);
  if (p.launch) {
    zip.file("llms.txt", p.launch.llmsTxt);
    zip.file("index.md", p.launch.pageMarkdown);
  }
  zip.file("robots.txt", "User-agent: *\nAllow: /\nSitemap: /sitemap.xml\n");
  zip.file("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>/</loc></url></urlset>\n`);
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
      "- Replace photo placeholders (shot list is in each placeholder's label).",
      "- Replace any [bracketed] placeholder copy with real facts, quotes and numbers.",
    ].join("\n"),
  );
  const buf = await zip.generateAsync({ type: "uint8array" });
  const name = (p.brand?.name ?? "site").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return new Response(buf as BodyInit, {
    headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${name}-bling.zip"` },
  });
}
