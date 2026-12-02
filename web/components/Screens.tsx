"use client";

import { useEffect, useRef, useState } from "react";
import type { Project } from "@/lib/project";
import type { CompetitorT } from "@/lib/schemas";
import { contrast, pageHtml, pickedSections, photoLookup, slotsOf, type Sliders } from "@/lib/render";

const TOPICS = ["Business and goal", "Audience", "Proof", "Voice", "Type and visuals", "Structure", "Motion", "SEO and AI search"] as const;

export function Interview({ p, currentId }: { p: Project; currentId?: string }) {
  const b = p.brand;
  const cur = p.questions.find((q) => q.id === currentId);
  const rows: [string, string | undefined, string][] = [
    ["Brand", b ? b.name : undefined, b?.nameIsGuess ? "Guess" : "From your prompt"],
    ["What you sell", b?.what, "From your prompt"],
    ["One action", b?.action, "From your prompt"],
    ["Where", b?.where, "From your prompt"],
    ["Business", b ? `${b.model} · ${b.vertical}` : undefined, "From your prompt"],
    ...p.questions.map((q) => [q.question, p.answers[q.id], q.id === currentId ? "Asking now" : "Your answer"] as [string, string | undefined, string]),
  ];
  return (
    <>
      <div className="chead">
        <div>
          <h2>Your brand brief</h2>
          <p>Fills in as you answer.</p>
        </div>
      </div>
      <div className="brief">
        <div className="panel" style={{ padding: 0 }}>
          <ul className="topics">
            {TOPICS.map((t) => {
              const qs = p.questions.filter((q) => q.topic === t);
              const done = qs.filter((q) => p.answers[q.id] != null).length;
              const now = cur?.topic === t;
              return (
                <li key={t} className={now ? "now" : qs.length && done === qs.length ? "d" : ""}>
                  {t}
                  <em>{qs.length ? `${done}/${qs.length}` : ""}</em>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="panel">
          <div className="facts">
            {rows.map(([k, v, src], i) => (
              <div className="fact" key={i}>
                <small>{k}</small>
                <span className={`v ${v ? "" : "pend"}`}>{v ?? (b ? "Waiting for your answer" : "Bling is reading your prompt")}</span>
                <span className={`tag ${src === "Asking now" ? "o" : src === "Guess" ? "o" : ""}`}>{src}</span>
              </div>
            ))}
          </div>
          <div className="panel" style={{ background: "var(--stone)", marginTop: 14, padding: 12, fontSize: 14 }}>
            <b>Next up:</b> Bling looks up who you compete with, then you confirm the list.
          </div>
        </div>
      </div>
    </>
  );
}

export function Competitors({ p, onChange, locked }: { p: Project; onChange: (c: CompetitorT[]) => void; locked: boolean }) {
  return (
    <>
      <div className="chead">
        <div>
          <h2>Competitor board</h2>
          <p>Who your buyers compare you with, and what they all do the same.</p>
        </div>
      </div>
      {!p.competitors.length && <div className="panel meta">Research is looking for your competitors.</div>}
      <div className="cgrid">
        {p.competitors.map((c, i) => (
          <div className="ccard" key={i}>
            {!locked && (
              <button className="x" aria-label={`Remove ${c.name}`} onClick={() => onChange(p.competitors.filter((_, j) => j !== i))}>
                ×
              </button>
            )}
            <span className={`tag ${c.source === "searched" ? "g" : c.source === "client" ? "" : "o"}`} style={{ alignSelf: "flex-start" }}>
              {c.source === "searched" ? "Found in search" : c.source === "client" ? "Added by you" : "Unverified"}
            </span>
            <h3>{c.name}</h3>
            {c.url && (
              <a href={c.url.startsWith("http") ? c.url : `https://${c.url}`} target="_blank" rel="noreferrer">
                {c.url}
              </a>
            )}
            {c.why && <p>{c.why}</p>}
            {c.claims && (
              <p>
                <b>Claims: </b>
                {c.claims}
              </p>
            )}
            {c.looks && (
              <p>
                <b>Looks: </b>
                {c.looks}
              </p>
            )}
          </div>
        ))}
      </div>
      {p.everyoneDoes && (
        <div className="two">
          <div className="panel">
            <div className="ptitle">Everyone does</div>
            <p style={{ fontSize: 17 }}>{p.everyoneDoes}</p>
          </div>
          <div className="panel dark">
            <div className="ptitle">Your white space</div>
            <p style={{ fontSize: 17 }}>{p.whiteSpace}</p>
          </div>
        </div>
      )}
    </>
  );
}

function Preview({ html, title, height }: { html: string; title: string; height?: number }) {
  const [phone, setPhone] = useState(false);
  return (
    <div className="browser" style={height ? { minHeight: height } : undefined}>
      <div className="bbar">
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span className="url">{title}</span>
        <span className="seg">
          <button className={phone ? "" : "on"} onClick={() => setPhone(false)}>
            Desktop
          </button>
          <button className={phone ? "on" : ""} onClick={() => setPhone(true)}>
            Phone
          </button>
        </span>
      </div>
      <div className={`frame ${phone ? "phone" : ""}`}>
        <iframe title="Site preview" sandbox="allow-scripts" srcDoc={html} data-preview />
      </div>
    </div>
  );
}

const SLIDERS: [keyof Sliders, string, string, string][] = [
  ["type", "Type", "Quiet", "Loud"],
  ["colour", "Colour", "Restrained", "Rich"],
  ["motion", "Motion", "Calm", "Cinematic"],
  ["density", "Density", "Airy", "Packed"],
];

export function Rulebook({ p, sampleHtml, onSliders }: { p: Project; sampleHtml: string; onSliders: (s: Sliders) => void }) {
  const r = p.rulebook;
  if (!r)
    return (
      <div className="chead">
        <div>
          <h2>Your brand rulebook</h2>
          <p>Brand agent is writing it from your answers and your competitors.</p>
        </div>
      </div>
    );
  const col = (t: string) => r.palette.find((c) => c.token === t)?.hex ?? "#ccc";
  return (
    <>
      <div className="chead">
        <div>
          <h2>{p.brand?.name} brand rulebook</h2>
          <p>Every page Bling builds must follow it, and the Critic checks against it. For: {r.forWho}</p>
        </div>
      </div>
      <div className="rb">
        <div className="panel">
          <div className="ptitle">Type</div>
          <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${encodeURIComponent(r.headFont).replace(/%20/g, "+")}:wght@400;600;700;800;900&family=${encodeURIComponent(r.bodyFont).replace(/%20/g, "+")}:wght@400;600&display=swap`} />
          <div className="spec" style={{ fontFamily: `"${r.headFont}"`, fontWeight: r.headWeight, textTransform: r.headCase, color: col("ink") }}>
            {p.brand?.name}
          </div>
          <div className="two" style={{ fontSize: 13.5 }}>
            <div>
              <b>{r.headFont} {r.headWeight}</b>
              <div className="meta">Headlines{r.headCase === "uppercase" ? ", all caps" : ""}</div>
            </div>
            <div style={{ fontFamily: `"${r.bodyFont}"` }}>
              <b>{r.bodyFont}</b>
              <div className="meta">Body and buttons</div>
            </div>
          </div>
        </div>
        <div className="panel">
          <div className="ptitle">Colour</div>
          <div className="swatches">
            {r.palette.map((c) => (
              <div key={c.token} className="sw" style={{ background: c.hex, color: contrast(c.hex, "#ffffff") > contrast(c.hex, "#111111") ? "#fff" : "#111" }}>
                <b>{c.name}</b>
                <span>
                  {c.hex} · {c.use}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="ptitle">Voice</div>
          <div className="voice">
            <div>
              <span className="tag g">Say</span>
              <ul>
                {r.voiceSay.map((v, i) => (
                  <li key={i}>&ldquo;{v}&rdquo;</li>
                ))}
              </ul>
            </div>
            <div>
              <span className="tag o">Never</span>
              <ul>
                {r.voiceNever.map((v, i) => (
                  <li key={i}>&ldquo;{v}&rdquo;</li>
                ))}
              </ul>
            </div>
          </div>
          <div className="ptitle" style={{ marginTop: 16 }}>
            Rules
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>
            <li>
              <b>Images:</b> {r.imageStyle}
            </li>
            {r.layoutRules.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
            <li>
              <b>We keep:</b> {r.keepFloor}
            </li>
            <li>
              <b>We break:</b> {r.breakCliche}
            </li>
          </ul>
        </div>
        <div className="panel">
          <div className="ptitle">Feel</div>
          <div className="sliders">
            {SLIDERS.map(([k, label, lo, hi]) => (
              <div className="sl" key={k}>
                <label htmlFor={`sl-${k}`}>
                  {label}
                  <span className="meta">{Math.round(r.sliders[k])}</span>
                </label>
                <input id={`sl-${k}`} type="range" min={0} max={100} value={r.sliders[k]} onChange={(e) => onSliders({ ...r.sliders, [k]: Number(e.target.value) })} />
                <div className="ends">
                  <span>{lo}</span>
                  <span>{hi}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ptitle" style={{ marginBottom: -6 }}>
        Live sample · every slider shows here
      </div>
      <Preview html={sampleHtml} title="Rulebook sample" height={520} />
    </>
  );
}

export function Build({
  p,
  html,
  selected,
  onSelect,
  onPick,
  working,
}: {
  p: Project;
  html: string;
  selected: string | null;
  onSelect: (id: string) => void;
  onPick: (sid: string, i: number) => void;
  working: boolean;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const sel = p.sections.find((s) => s.id === selected);
  useEffect(() => {
    if (!selected) return;
    const f = wrap.current?.querySelector("iframe");
    const send = () => f?.contentWindow?.postMessage({ bling: "scroll", id: selected }, "*");
    const t = setTimeout(send, 250);
    return () => clearTimeout(t);
  }, [selected, html]);
  const done = p.sections.filter((s) => s.options.length).length;
  return (
    <>
      <div className="chead">
        <div>
          <h2>Home</h2>
          <p>
            Live preview built from your rulebook · {done} of {p.sections.length} sections ready. Photos go in at Review, where you can upload your own.
          </p>
        </div>
      </div>
      <div className="bgrid">
        <div className="panel" style={{ padding: 0, alignSelf: "start" }}>
          <ul className="slist">
            {p.sections.map((s) => (
              <li key={s.id}>
                <button className={s.id === selected ? "on" : ""} onClick={() => onSelect(s.id)} disabled={!s.options.length}>
                  {s.name}
                  <em>{s.options.length ? (s.options.length > 1 ? `${s.options.length} options` : "ready") : "building"}</em>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12, minHeight: 0 }} ref={wrap}>
          {sel && sel.options.length > 1 && (
            <div className="panel" style={{ padding: 12 }}>
              <div className="ptitle">{sel.name}: pick one</div>
              <div className="optrow">
                {sel.options.map((o, i) => (
                  <button key={i} className={`opt ${i === sel.picked ? "pick" : ""}`} onClick={() => onPick(sel.id, i)} disabled={working}>
                    <span className="k">{"ABC"[i]}</span>
                    <span>
                      <b>{o.label}</b>
                      <span>{o.note}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {html ? <Preview html={html} title={`${(p.brand?.name ?? "site").toLowerCase().replace(/[^a-z0-9]+/g, "")}.bling.site`} /> : <div className="panel meta">The first section is on its way.</div>}
        </div>
      </div>
    </>
  );
}

type PhotoActions = {
  working: boolean;
  onUpload: (f: FileList) => void;
  onFill: () => void;
  onSetFill: (slot: string, photoId: string | null) => void;
  onAnother: (slot: string) => void;
  onShot: (slot: string) => void;
  onRemove: (photoId: string) => void;
};

const SOURCE = { upload: "Yours", ai: "AI shot", pexels: "Pexels" } as const;

function Photos({ p, working, onUpload, onFill, onSetFill, onAnother, onShot, onRemove }: { p: Project } & PhotoActions) {
  const input = useRef<HTMLInputElement>(null);
  const slots = slotsOf(pickedSections(p.sections));
  const byId = new Map(p.photos.map((x) => [x.id, x]));
  const uploads = p.photos.filter((x) => x.source === "upload");
  const names = new Map(p.sections.map((s) => [s.id, s.name]));
  const empty = slots.filter((s) => !byId.get(p.fills[s.key] ?? "")).length;
  return (
    <div className="panel">
      <div className="ptitle" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Photos</span>
        <span>
          {slots.length - empty} of {slots.length} filled
        </span>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn s" disabled={working} onClick={() => input.current?.click()}>
          Upload your photos
        </button>
        {empty > 0 && (
          <button className="btn s l" disabled={working} onClick={onFill}>
            Fill empty spots
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          hidden
          data-upload
          onChange={(e) => {
            if (e.target.files?.length) onUpload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      <p className="meta" style={{ marginTop: 8 }}>
        Your photos always come first. Bling looks at each one and puts it where it fits.{" "}
        {p.tools?.ai
          ? "Empty spots get a photo made with Higgsfield, using your product photos as the reference so your product stays real."
          : p.tools?.stock
            ? "Empty spots get a licensed stock photo from Pexels."
            : "Upload a photo for each spot."}
      </p>
      <ul className="slots">
        {slots.map((s) => {
          const ph = byId.get(p.fills[s.key] ?? "");
          return (
            <li key={s.key}>
              <div className="thumb" style={ph ? { backgroundImage: `url("${ph.url}")` } : undefined} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5 }}>
                  <b>{names.get(s.sectionId)}</b>{" "}
                  <span className={`tag ${ph ? (ph.source === "upload" ? "g" : "") : "o"}`}>{ph ? SOURCE[ph.source] : p.shotQueue.includes(s.key) ? "Making" : "Empty"}</span>
                </div>
                <div className="meta" title={s.label}>
                  {s.label.slice(0, 70)}
                </div>
                {ph?.source === "pexels" && ph.credit && (
                  <div className="meta">
                    Photo by{" "}
                    <a href={ph.creditUrl} target="_blank" rel="noreferrer">
                      {ph.credit}
                    </a>{" "}
                    on Pexels
                  </div>
                )}
                <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                  {uploads.length > 0 && (
                    <select aria-label="Use one of your photos" value={ph?.source === "upload" ? ph.id : ""} disabled={working} onChange={(e) => onSetFill(s.key, e.target.value || null)}>
                      <option value="">{ph?.source === "upload" ? "Remove photo" : "Use your photo"}</option>
                      {uploads.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {p.tools?.ai && (
                    <button className="ghost" disabled={working} onClick={() => onShot(s.key)}>
                      {ph?.source === "ai" ? "New AI shot" : "Make an AI shot"}
                    </button>
                  )}
                  {p.tools?.stock && (
                    <button className="ghost" disabled={working} onClick={() => onAnother(s.key)}>
                      {ph?.source === "pexels" ? "Another stock photo" : "Find a stock photo"}
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {uploads.length > 0 && (
        <>
          <div className="ptitle" style={{ marginTop: 14 }}>
            Your uploads
          </div>
          <div className="ups">
            {uploads.map((u) => (
              <div key={u.id} className="up" style={{ backgroundImage: `url("${u.url}")` }} title={u.name}>
                <button aria-label={`Remove ${u.name}`} disabled={working} onClick={() => onRemove(u.id)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function Review({ p, html, ...actions }: { p: Project; html: string } & PhotoActions) {
  const last = p.critic[p.critic.length - 1];
  return (
    <>
      <div className="chead">
        <div>
          <h2>Review your site</h2>
          <p>Click anything on the page to comment or ask for a change.</p>
        </div>
      </div>
      <div className="bgrid rgrid">
        <div style={{ display: "grid", gap: 12, alignContent: "start" }}>
          <div className="panel dark">
            <div className="ptitle">Critic {last ? `· round ${last.round} of 3` : ""}</div>
            {last ? (
              <>
                <div className="score">
                  {last.score}
                  <small>/100</small>
                </div>
                <p style={{ marginTop: 8, fontSize: 14 }}>{last.summary}</p>
                <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                  {p.critic.map((c) => (
                    <span key={c.round} className={`tag ${c.verdict === "PASS" ? "g" : "o"}`}>
                      R{c.round} {c.score}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <p style={{ fontSize: 14 }}>Not run yet. It checks every Bling rule and your rulebook, fixes what it can, at most 3 rounds.</p>
            )}
            {p.handoff === "designer" && <p className="tag o" style={{ marginTop: 10 }}>With a Bling designer</p>}
          </div>
          {last && (
            <div className="panel">
              <ul className="checks">
                {last.checks.map((c, i) => (
                  <li key={i}>
                    <span>
                      <b>{c.rule}</b> {c.name}
                      <span className="meta" style={{ display: "block" }}>
                        {c.note}
                      </span>
                    </span>
                    <span className={`tag ${c.pass ? "g" : "o"}`}>{c.pass ? "Pass" : "Fail"}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Photos p={p} {...actions} />
          <div className="panel">
            <div className="ptitle">Comments</div>
            {p.comments.length ? (
              <ul className="comments">
                {p.comments.map((c) => (
                  <li key={c.id}>
                    <span className={`tag ${c.status === "done" ? "g" : ""}`}>{c.status === "done" ? "Done" : "Open"}</span> <b>{p.sections.find((s) => s.id === c.sectionId)?.name}</b>
                    {c.target ? <span className="meta"> · &ldquo;{c.target.slice(0, 50)}&rdquo;</span> : null}
                    <div>{c.text}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="meta">No comments yet.</p>
            )}
          </div>
        </div>
        <Preview html={html} title="Review" />
      </div>
    </>
  );
}

export function Launch({ p }: { p: Project }) {
  const L = p.launch;
  const r = p.rulebook!;
  const html = pageHtml({ rulebook: r, sliders: r.sliders, sections: pickedSections(p.sections), title: p.plan?.siteTitle ?? "", launch: L, photoFor: photoLookup(p.photos, p.fills) });
  const h1 = (html.match(/<h1[\s>]/gi) ?? []).length;
  const slots = slotsOf(pickedSections(p.sections));
  const imgs = slots.length;
  const labelled = slots.filter((x) => x.label).length;
  const filled = slots.filter((x) => p.photos.some((ph) => ph.id === p.fills[x.key])).length;
  const aiShots = slots.filter((x) => p.photos.some((ph) => ph.id === p.fills[x.key] && ph.source === "ai")).length;
  const col = (t: string) => r.palette.find((c) => c.token === t)?.hex ?? "#000000";
  const inkBg = contrast(col("ink"), col("bg"));
  const last = p.critic[p.critic.length - 1];
  const items: { ok: boolean; t: string; d: string }[] = [
    { ok: !!L && L.metaTitle.length <= 60, t: "Page title", d: L ? `${L.metaTitle} (${L.metaTitle.length} chars)` : "Missing" },
    { ok: !!L && L.metaDescription.length <= 160, t: "Meta description", d: L ? `${L.metaDescription.length} chars` : "Missing" },
    { ok: h1 === 1, t: "One H1", d: `${h1} found` },
    { ok: imgs === labelled, t: "Alt text on every image", d: `${labelled} of ${imgs}` },
    { ok: filled === imgs, t: "Photos", d: `${filled} of ${imgs} spots filled${aiShots ? `, ${aiShots} AI shot${aiShots > 1 ? "s" : ""} to check for product accuracy` : ""}` },
    { ok: inkBg >= 4.5, t: "Text contrast", d: `${inkBg.toFixed(1)}:1 (needs 4.5)` },
    { ok: !!L?.jsonLd, t: "Schema.org data", d: "Organisation JSON-LD" },
    { ok: !!L?.llmsTxt, t: "llms.txt for AI search", d: "Included in the download" },
    { ok: !!L?.faq.length, t: "FAQ answers", d: `${L?.faq.length ?? 0} buyer questions` },
    { ok: !!last && last.verdict === "PASS", t: "Critic", d: last ? `${last.score}/100 after ${last.round} round${last.round > 1 ? "s" : ""}` : "Not run" },
  ];
  return (
    <>
      <div className="chead">
        <div>
          <h2>Launch checklist</h2>
          <p>
            {items.filter((i) => i.ok).length} of {items.length} checks pass
          </p>
        </div>
        <a className="btn" href={`/api/projects/${p.id}/export`}>
          Download site (.zip)
        </a>
      </div>
      <div className="launch">
        <div className="panel">
          <div className="ptitle">SEO and access</div>
          <ul className="ck">
            {items.slice(0, 6).map((i) => (
              <li key={i.t}>
                <i className={i.ok ? "ok" : "no"}>{i.ok ? "✓" : "!"}</i>
                <span>
                  {i.t}
                  <small>{i.d}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <div className="ptitle">AI search and quality</div>
          <ul className="ck">
            {items.slice(6).map((i) => (
              <li key={i.t}>
                <i className={i.ok ? "ok" : "no"}>{i.ok ? "✓" : "!"}</i>
                <span>
                  {i.t}
                  <small>{i.d}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="panel">
          <div className="ptitle">Not in this version yet</div>
          <ul className="ck">
            <li>
              <i>·</i>
              <span>
                Custom domain and hosting<small>Download the zip and host it anywhere for now</small>
              </span>
            </li>
            <li>
              <i>·</i>
              <span>
                Photos in other sizes<small>Each photo is used as uploaded, cropped to fit</small>
              </span>
            </li>
            <li>
              <i>·</i>
              <span>
                Inner pages<small>This version builds the home page</small>
              </span>
            </li>
          </ul>
        </div>
      </div>
      <Preview html={html} title={L?.metaTitle ?? "Final"} />
    </>
  );
}
