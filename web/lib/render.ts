/*
 * Turns a rulebook + built sections into a real web page.
 * Used for the live preview (iframe), the rulebook sample, review mode and the export.
 * Pure functions: safe on server and client.
 */
import type { RulebookT, SectionCodeT, LaunchPackT } from "./schemas";
import type { BuiltSection } from "./project";

export type Sliders = { type: number; colour: number; motion: number; density: number };

const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, Number.isFinite(n) ? n : 50));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function hex(rb: RulebookT, token: string, fallback: string) {
  const c = rb.palette.find((x) => x.token === token)?.hex ?? fallback;
  return /^#[0-9a-f]{6}$/i.test(c) ? c : fallback;
}

function luminance(h: string) {
  const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

export function fontsHref(rb: RulebookT) {
  const fam = Array.from(new Set([rb.headFont, rb.bodyFont]))
    .map((f) => `family=${encodeURIComponent(f).replace(/%20/g, "+")}:wght@400;500;600;700;800;900`)
    .join("&");
  return `https://fonts.googleapis.com/css2?${fam}&display=swap`;
}

/** CSS custom properties from rulebook colours and the four sliders. */
export function tokensCss(rb: RulebookT, sl: Sliders) {
  const t = clamp(sl.type) / 100;
  const c = clamp(sl.colour) / 100;
  const d = clamp(sl.density) / 100;
  const m = clamp(sl.motion) / 100;
  const accent = hex(rb, "accent", "#C8102E");
  const onAccent = contrast(accent, "#FFFFFF") >= contrast(accent, "#111111") ? "#FFFFFF" : "#111111";
  const display = lerp(2.6, 6.2, t);
  return `:root{
--bg:${hex(rb, "bg", "#FAF8F4")};--surface:${hex(rb, "surface", "#FFFFFF")};--ink:${hex(rb, "ink", "#141414")};--muted:${hex(rb, "muted", "#5c5c5c")};
--accent:${accent};--accent2:${hex(rb, "accent2", "#DDD6C8")};--on-accent:${onAccent};
--tint:color-mix(in oklab, var(--accent2) ${Math.round(lerp(25, 100, c))}%, var(--bg));
--line:color-mix(in oklab, var(--ink) 14%, transparent);
--font-head:"${rb.headFont}",system-ui,sans-serif;--font-body:"${rb.bodyFont}",system-ui,sans-serif;
--head-weight:${Math.round(rb.headWeight) || 700};--head-case:${rb.headCase};
--fs-display:clamp(${(display * 0.55).toFixed(2)}rem, ${(display * 1.45).toFixed(2)}vw, ${display.toFixed(2)}rem);
--fs-h2:clamp(1.9rem, ${lerp(3.2, 4.6, t).toFixed(2)}vw, ${lerp(2.6, 4.2, t).toFixed(2)}rem);
--fs-h3:${lerp(1.15, 1.45, t).toFixed(2)}rem;--fs-lead:${lerp(1.1, 1.4, t).toFixed(2)}rem;--fs-body:1.0625rem;--fs-small:.875rem;
--pad-section:${Math.round(lerp(150, 56, d))}px;--gap:${Math.round(lerp(36, 16, d))}px;--gutter:clamp(16px, 4vw, ${Math.round(lerp(72, 32, d))}px);--maxw:${Math.round(lerp(1180, 1320, d))}px;
--radius:${Math.round(lerp(4, 14, c))}px;
--motion-dur:${Math.round(lerp(0, 1100, m))}ms;--motion-dist:${Math.round(lerp(0, 48, m))}px;
}`;
}

const BASE_CSS = `*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--font-body);font-size:var(--fs-body);line-height:1.5;-webkit-font-smoothing:antialiased;overflow-x:hidden}
img{max-width:100%;display:block}
.bl-btn{display:inline-flex;align-items:center;gap:8px;padding:14px 22px;border-radius:var(--radius);background:var(--accent);color:var(--on-accent);font:600 1rem/1 var(--font-body);text-decoration:none;border:0;cursor:pointer}
.bl-btn--ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.bl-img{width:100%;border-radius:var(--radius);background:color-mix(in oklab,var(--accent2) 55%,var(--surface));position:relative;overflow:hidden;min-height:120px}
img.bl-img{display:block;height:auto;object-fit:cover;min-height:0;background:color-mix(in oklab,var(--accent2) 55%,var(--surface))}
.bl-img::after{content:"Photo: " attr(aria-label);position:absolute;left:12px;right:12px;bottom:12px;font:500 12px/1.35 var(--font-body);color:color-mix(in oklab,var(--ink) 70%,transparent)}
input,select,textarea{font:inherit;padding:12px 14px;border-radius:var(--radius);border:1.5px solid var(--line);background:var(--surface);color:var(--ink)}
[data-reveal]{opacity:1}
.bl-js [data-reveal]{opacity:0;transform:translateY(var(--motion-dist));transition:opacity var(--motion-dur) ease, transform var(--motion-dur) cubic-bezier(.2,.7,.2,1)}
.bl-js [data-reveal].in-view{opacity:1;transform:none}
@media (prefers-reduced-motion:reduce){.bl-js [data-reveal]{opacity:1;transform:none;transition:none}}`;

const REVEAL_JS = `(function(){var d=document.documentElement;var dur=parseInt(getComputedStyle(d).getPropertyValue('--motion-dur'))||0;if(!dur||!('IntersectionObserver' in window))return;d.classList.add('bl-js');var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}})},{threshold:.15});document.querySelectorAll('[data-reveal]').forEach(function(el){io.observe(el)})})();`;

/** Preview: lets the Bling app scroll the page to a section. */
const PREVIEW_JS = `window.addEventListener('message',function(e){var d=e.data||{};if(d.bling==='scroll'){var s=document.querySelector('section[data-section="'+d.id+'"]');if(s)s.scrollIntoView({behavior:'smooth',block:'start'})}});`;

/** Review mode: click anything to comment. Sends the section id and clicked text to the Bling app. */
const REVIEW_JS = `(function(){var st=document.createElement('style');st.textContent='section[data-section]{cursor:crosshair}section[data-section]:hover{outline:2px dashed #FF5A1F;outline-offset:-2px}.bl-pin{outline:3px solid #FF5A1F!important;outline-offset:-3px}';document.head.appendChild(st);document.addEventListener('click',function(e){var s=e.target.closest('section[data-section]');if(!s)return;e.preventDefault();document.querySelectorAll('.bl-pin').forEach(function(x){x.classList.remove('bl-pin')});s.classList.add('bl-pin');var t=(e.target.innerText||e.target.getAttribute('aria-label')||e.target.getAttribute('alt')||'').trim().slice(0,120);parent.postMessage({bling:'comment',sectionId:s.getAttribute('data-section'),target:t},'*')},true)})();`;

/* ---- sanitising Claude's section code ---- */

export function cleanHtml(html: string) {
  return html
    .replace(/<\s*(script|style|iframe|object|embed|link|meta|base)[\s\S]*?(<\s*\/\s*\1\s*>|\/?>)/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/(href|src|action)\s*=\s*("|')\s*javascript:[^"']*\2/gi, '$1="#"')
    .replace(/<\s*\/?\s*section\b[^>]*>/gi, "");
}

export function cleanCss(css: string, scope: string) {
  let c = css.replace(/<\/?style[^>]*>/gi, "").replace(/@import[^;]+;/gi, "").replace(/url\(\s*['"]?\s*(?:https?:|javascript:)[^)]*\)/gi, "none");
  // Make sure global selectors cannot leak out of the section.
  c = c.replace(/(^|})\s*(html|body|:root|\*)\s*{/g, `$1 .${scope}{`);
  return c;
}

/* ---- photo slots ---- */

export type Slot = { key: string; sectionId: string; index: number; label: string; ratio: string };
export type PhotoRef = { url: string; alt?: string };
export type PhotoFor = (slotKey: string) => PhotoRef | null;

const SLOT_RE = /<div\b([^>]*\bclass\s*=\s*"[^"]*\bbl-img\b[^"]*"[^>]*)>\s*<\/div>/gi;
const attr = (attrs: string, name: string) => (attrs.match(new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, "i")) ?? [])[1] ?? "";

/** Every photo spot in the picked option of each section, in page order. */
export function slotsOf(sections: { id: string; code: SectionCodeT }[]): Slot[] {
  const out: Slot[] = [];
  for (const s of sections) {
    let i = 0;
    for (const m of cleanHtml(s.code.html).matchAll(SLOT_RE)) {
      const style = attr(m[1], "style");
      out.push({ key: `${s.id}:${i}`, sectionId: s.id, index: i, label: attr(m[1], "aria-label") || attr(m[1], "data-alt"), ratio: (style.match(/aspect-ratio\s*:\s*([\d.]+\s*\/\s*[\d.]+)/i) ?? [])[1] ?? "4 / 3" });
      i++;
    }
  }
  return out;
}

const escAttr = (v: string) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function fillSlots(sectionId: string, html: string, photoFor?: PhotoFor) {
  let i = 0;
  return html.replace(SLOT_RE, (whole, attrs: string) => {
    const key = `${sectionId}:${i++}`;
    const ph = photoFor?.(key);
    if (!ph) return whole.replace(/^<div\b/i, `<div data-slot="${key}"`);
    const cls = attr(attrs, "class");
    const style = attr(attrs, "style");
    const alt = ph.alt || attr(attrs, "aria-label");
    return `<img class="${escAttr(cls)} has-photo" data-slot="${key}" src="${escAttr(ph.url)}" alt="${escAttr(alt)}" style="${escAttr(style)}" loading="lazy" decoding="async">`;
  });
}

export function sectionHtml(s: { id: string }, code: SectionCodeT, photoFor?: PhotoFor) {
  const scope = `s-${s.id}`;
  return `<section class="${scope}" data-section="${s.id}">${fillSlots(s.id, cleanHtml(code.html), photoFor)}</section>\n<style>${cleanCss(code.css, scope)}</style>`;
}

export function pageHtml(opts: {
  rulebook: RulebookT;
  sliders: Sliders;
  sections: { id: string; code: SectionCodeT }[];
  title: string;
  review?: boolean;
  preview?: boolean;
  launch?: LaunchPackT | null;
  photoFor?: PhotoFor;
}) {
  const { rulebook: rb, sliders, sections, title, review, preview, launch, photoFor } = opts;
  const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const meta = launch
    ? `<meta name="description" content="${esc(launch.metaDescription)}"><meta property="og:title" content="${esc(launch.ogTitle)}"><meta property="og:description" content="${esc(launch.ogDescription)}"><script type="application/ld+json">${launch.jsonLd.replace(/</g, "\\u003c")}</script>`
    : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(launch?.metaTitle || title)}</title>${meta}
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${fontsHref(rb)}">
<style>${tokensCss(rb, sliders)}\n${BASE_CSS}</style></head><body>
${sections.map((s) => sectionHtml(s, s.code, photoFor)).join("\n")}
<script>${REVEAL_JS}</script>${preview || review ? `<script>${PREVIEW_JS}</script>` : ""}${review ? `<script>${REVIEW_JS}</script>` : ""}
</body></html>`;
}

export function pickedSections(sections: BuiltSection[]) {
  return sections.filter((s) => s.options.length).map((s) => ({ id: s.id, code: s.options[Math.min(s.picked, s.options.length - 1)] }));
}

/** A small sample page for the rulebook screen, so sliders show their effect before anything is built. */
export function rulebookSample(rb: RulebookT, sliders: Sliders, name: string, line: string) {
  const sample: SectionCodeT = {
    label: "sample",
    note: "",
    html: `<div class="in"><h1 data-reveal>${name}</h1><div class="row"><p class="lead">${line}</p><div class="act"><a class="bl-btn" href="#">Main action</a><a class="bl-btn bl-btn--ghost" href="#">Second action</a></div></div><div class="g"><div class="bl-img" role="img" aria-label="hero photo from your shot list" style="aspect-ratio:4/3"></div><div class="t"><h2>A section heading</h2><p>Body text in your voice. This sample uses only your rulebook, so every slider shows here before anything is built.</p></div></div></div>`,
    css: `.s-sample{padding:var(--pad-section) var(--gutter)}.s-sample .in{max-width:var(--maxw);margin-inline:auto}.s-sample h1{font-family:var(--font-head);font-weight:var(--head-weight);text-transform:var(--head-case);font-size:var(--fs-display);line-height:.95;letter-spacing:-.03em;margin:0 0 var(--gap)}.s-sample h2{font-family:var(--font-head);font-weight:var(--head-weight);text-transform:var(--head-case);font-size:var(--fs-h2);line-height:1;margin:0 0 12px}.s-sample .row{display:flex;justify-content:space-between;gap:var(--gap);flex-wrap:wrap;align-items:end}.s-sample .lead{font-size:var(--fs-lead);max-width:36ch;margin:0}.s-sample .act{display:flex;gap:10px;flex-wrap:wrap}.s-sample .g{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);margin-top:calc(var(--gap)*1.5);align-items:center}.s-sample .t{background:var(--tint);padding:var(--gap);border-radius:var(--radius)}.s-sample .t p{color:var(--muted)}@media (max-width:640px){.s-sample .g{grid-template-columns:1fr}}`,
  };
  return pageHtml({ rulebook: rb, sliders, sections: [{ id: "sample", code: sample }], title: name });
}

/** Plain text of the page for the Launch agent and the Critic. */
export function pageText(html: string) {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Look up the photo for each slot from a project's photos and fills. */
export function photoLookup(photos: { id: string; url: string; alt: string }[], fills: Record<string, string>, urlFor?: (id: string, url: string) => string): PhotoFor {
  const byId = new Map(photos.map((p) => [p.id, p]));
  return (key) => {
    const ph = byId.get(fills[key] ?? "");
    return ph ? { url: urlFor ? urlFor(ph.id, ph.url) : ph.url, alt: ph.alt } : null;
  };
}
