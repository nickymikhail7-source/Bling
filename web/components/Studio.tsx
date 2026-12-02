"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Project, Stage } from "@/lib/project";
import { STAGES, STAGE_LABEL } from "@/lib/project";
import type { CompetitorT } from "@/lib/schemas";
import { pageHtml, pickedSections, photoLookup, rulebookSample, type Sliders } from "@/lib/render";
import { Interview, Competitors, Rulebook, Build, Review, Launch } from "./Screens";

type Err = { code: string; message: string; retry: () => void };

const ERR_COPY: Record<string, string> = {
  rate_limited: "Claude is busy right now. Try again in a minute.",
  refused: "Claude declined this one. Try rewording it.",
  bad_shape: "Claude's answer came back in the wrong shape twice. Trying again usually fixes it.",
};

export default function Studio({ id }: { id: string }) {
  const [p, setP] = useState<Project | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [since, setSince] = useState(0);
  const [now, setNow] = useState(0);
  const [error, setError] = useState<Err | null>(null);
  const [text, setText] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [pending, setPending] = useState<{ sectionId: string; target: string } | null>(null);
  const [looping, setLooping] = useState(false);
  const threadRef = useRef<HTMLDivElement>(null);
  const sliderTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch(`/api/projects/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error?.message ?? "Not found");
        setP(d.project);
      })
      .catch((e) => setLoadErr(e.message));
  }, [id]);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const run = useCallback(
    async (body: Record<string, unknown>, label: string | null): Promise<Project | null> => {
      if (label) {
        setBusy(label);
        setSince(Date.now());
        setNow(Date.now());
      }
      setError(null);
      try {
        const r = await fetch(`/api/projects/${id}/run`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const d = await r.json().catch(() => ({ error: { code: "server", message: "The server did not answer." } }));
        if (!r.ok) throw d.error ?? { code: "server", message: "Something went wrong" };
        setP(d.project);
        return d.project as Project;
      } catch (e) {
        const er = e as { code?: string; message?: string };
        setError({ code: er.code ?? "server", message: ERR_COPY[er.code ?? ""] ?? er.message ?? "Something went wrong", retry: () => run(body, label) });
        return null;
      } finally {
        if (label) setBusy(null);
      }
    },
    [id],
  );

  /* The driver: starts the next automatic step when nothing is running. */
  useEffect(() => {
    if (!p || busy || error || looping) return;
    if (p.stage === "interview") {
      if (!p.brand) run({ action: "start" }, "Reading your prompt");
      else if (!p.interviewDone && p.questions.every((q) => p.answers[q.id] != null)) run({ action: "more_questions" }, "Thinking about what else to ask");
    } else if (p.stage === "competitors" && !p.competitors.length) run({ action: "competitors" }, "Searching for your competitors");
    else if (p.stage === "rulebook" && !p.rulebook) run({ action: "rulebook" }, "Writing your brand rulebook");
    else if (p.stage === "review" && !p.photosAuto) run({ action: "fill_photos" }, "Placing photos on your page");
    else if (p.stage === "review" && p.shotQueue.length) {
      const key = p.shotQueue[0];
      const name = p.sections.find((s) => s.id === key.split(":")[0])?.name ?? "your page";
      run({ action: "ai_photo", slot: key }, `Making a photo for ${name} with Higgsfield (${p.shotQueue.length} to go)`);
    }
    else if (p.stage === "build") {
      const next = p.sections.find((s) => !s.options.length);
      if (next) {
        setSelected(next.id);
        run({ action: "section", sectionId: next.id }, `Designing ${next.name}${next.key ? " (3 options)" : ""}`);
      }
    }
  }, [p, busy, error, looping, run]);

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: "smooth" });
  }, [p?.chat.length, busy, error]);

  /* Review: comments come from clicks inside the preview. */
  useEffect(() => {
    const on = (e: MessageEvent) => {
      const d = e.data as { bling?: string; sectionId?: string; target?: string };
      if (d?.bling === "comment" && d.sectionId) {
        setPending({ sectionId: d.sectionId, target: d.target ?? "" });
        setSelected(d.sectionId);
      }
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  const setSliders = (s: Sliders) => {
    if (!p?.rulebook) return;
    setP({ ...p, rulebook: { ...p.rulebook, sliders: s } });
    if (sliderTimer.current) clearTimeout(sliderTimer.current);
    sliderTimer.current = setTimeout(() => run({ action: "sliders", sliders: s }, null), 500);
  };

  const setCompetitors = (c: CompetitorT[]) => {
    if (!p) return;
    setP({ ...p, competitors: c });
    run({ action: "competitors_set", competitors: c }, null);
  };

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setBusy(`Uploading ${list.length} photo${list.length > 1 ? "s" : ""}`);
    setSince(Date.now());
    setError(null);
    try {
      const fd = new FormData();
      for (const f of list) {
        const small = await shrink(f);
        fd.append("files", small.file, small.file.name);
        fd.append(`dims:${small.file.name}`, `${small.w}x${small.h}`);
      }
      const r = await fetch(`/api/projects/${id}/photos`, { method: "POST", body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw d.error ?? { code: "server", message: "Upload failed" };
      setP(d.project);
      setBusy(null);
      if ((d.project as Project).stage === "review") await run({ action: "fill_photos" }, "Placing your photos");
    } catch (e) {
      const er = e as { code?: string; message?: string };
      setError({ code: er.code ?? "server", message: er.message ?? "Upload failed", retry: () => upload(list) });
    } finally {
      setBusy(null);
    }
  }

  async function criticLoop() {
    setLooping(true);
    try {
      let cur = p;
      while (cur) {
        const round = cur.critic.length + 1;
        if (round > 3) break;
        cur = await run({ action: "critic" }, `Critic is checking the page (round ${round} of 3)`);
        if (!cur) break;
        const last = cur.critic[cur.critic.length - 1];
        if (last.verdict === "PASS" || last.round >= 3 || !last.fixes.length) break;
        const bySection = new Map<string, string[]>();
        for (const f of last.fixes) bySection.set(f.sectionId, [...(bySection.get(f.sectionId) ?? []), `[${f.rule}] ${f.fix}`]);
        for (const [sid, fixes] of bySection) {
          const name = cur.sections.find((s) => s.id === sid)?.name ?? sid;
          const next: Project | null = await run({ action: "revise", sectionId: sid, ask: `Critic fixes:\n${fixes.join("\n")}`, commentIds: [] }, `Fixing ${name}`);
          if (!next) return;
          cur = next;
        }
      }
    } finally {
      setLooping(false);
    }
  }

  async function applyComments() {
    if (!p) return;
    const open = p.comments.filter((c) => c.status === "open");
    const by = new Map<string, typeof open>();
    for (const c of open) by.set(c.sectionId, [...(by.get(c.sectionId) ?? []), c]);
    setLooping(true);
    try {
      for (const [sid, cs] of by) {
        const name = p.sections.find((s) => s.id === sid)?.name ?? sid;
        const ask = cs.map((c) => (c.target ? `On "${c.target}": ${c.text}` : c.text)).join("\n");
        const r = await run({ action: "revise", sectionId: sid, ask, commentIds: cs.map((c) => c.id) }, `Changing ${name}`);
        if (!r) break;
      }
    } finally {
      setLooping(false);
    }
  }

  const currentQ = p?.questions.find((q) => p.answers[q.id] == null);

  function submit(v: string) {
    if (!p || !v.trim()) return;
    const t = v.trim();
    setText("");
    switch (p.stage) {
      case "interview":
        if (currentQ) run({ action: "answer", questionId: currentQ.id, answer: t }, null);
        break;
      case "competitors":
        setCompetitors([...p.competitors, { name: t, url: "", why: "Added by you", claims: "", looks: "", source: "client" }]);
        break;
      case "rulebook":
        run({ action: "rulebook", change: t }, "Changing your rulebook");
        break;
      case "build":
        if (selected) run({ action: "revise", sectionId: selected, ask: t }, "Making your change");
        break;
      case "review": {
        const sid = pending?.sectionId ?? selected ?? p.sections[0]?.id;
        if (sid) run({ action: "comment", sectionId: sid, target: pending?.target ?? "", text: t }, null);
        setPending(null);
        break;
      }
      default:
        break;
    }
  }

  const sliders = p?.rulebook?.sliders;
  const sectionsKey = JSON.stringify(p?.sections.map((s) => [s.id, s.picked, s.options[s.picked]?.css.length, s.options[s.picked]?.html.length]));
  const previewHtml = useMemo(() => {
    if (!p?.rulebook || !sliders) return "";
    const built = pickedSections(p.sections);
    if (!built.length) return "";
    return pageHtml({ rulebook: p.rulebook, sliders, sections: built, title: p.plan?.siteTitle ?? "", preview: p.stage === "build", review: p.stage === "review", photoFor: photoLookup(p.photos, p.fills) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p?.rulebook, sliders, sectionsKey, p?.stage, p?.photos, p?.fills]);
  const sampleHtml = useMemo(() => (p?.rulebook && sliders ? rulebookSample(p.rulebook, sliders, p.brand?.name ?? "Your brand", p.rulebook.voiceSay[0] ?? p.brand?.what ?? "") : ""), [p?.rulebook, sliders, p?.brand]);

  if (loadErr)
    return (
      <main className="start">
        <h1>Not found</h1>
        <p className="sub">{loadErr}</p>
        <p style={{ marginTop: 20 }}>
          <a className="btn" href="/">
            Start a new site
          </a>
        </p>
      </main>
    );
  if (!p)
    return (
      <main className="start">
        <div className="thinking" style={{ justifyContent: "center" }}>
          <span className="spin" /> Loading
        </div>
      </main>
    );

  const stageIdx = STAGES.indexOf(p.stage);
  const reached = (s: Stage) => {
    if (s === "interview") return !!p.brand;
    if (s === "competitors") return p.interviewDone;
    if (s === "rulebook") return p.competitorsConfirmed;
    if (s === "build") return p.rulebookApproved;
    if (s === "review") return p.sections.length > 0 && p.sections.every((x) => x.options.length);
    if (s === "launch") return !!p.launch;
    return false;
  };
  const working = !!busy || looping;
  const lastCritic = p.critic[p.critic.length - 1];
  const placeholder: Record<Stage, string> = {
    start: "",
    interview: currentQ ? "Or answer in your own words" : "Waiting for Bling",
    competitors: "Add a competitor by name",
    rulebook: "Ask for a change, like a warmer red",
    build: selected ? `Ask for a change to ${p.sections.find((s) => s.id === selected)?.name ?? "this section"}` : "Pick a section first",
    review: pending ? "Write your comment" : "Click the page, or comment on the selected section",
    launch: "Ask anything before launch",
  };

  return (
    <>
      <header className="top">
        <a className="brand" href="/">
          <span>
            Bling<span className="dot" />
          </span>
          <span className="proj">{p.brand?.name ?? "New site"}</span>
        </a>
        <nav className="stages" aria-label="Steps">
          {STAGES.map((s, i) => {
            const cls = s === p.stage ? "now" : i < stageIdx || (s !== "start" && reached(s)) ? "done" : "";
            const can = cls === "done" && s !== "start" && !working;
            return (
              <button key={s} className={`stg ${cls}`} disabled={!can} onClick={() => (s === "start" ? null : run({ action: "goto", stage: s }, null))} aria-current={s === p.stage ? "step" : undefined}>
                <i>{i + 1}</i>
                <span>{STAGE_LABEL[s]}</span>
              </button>
            );
          })}
        </nav>
        <div className="me">
          {p.mode === "demo" && <span className="tag o">Demo</span>}
          <a className="ghost hide-sm" href="/">
            New site
          </a>
        </div>
      </header>

      <div className="app">
        <aside className="chat">
          <div className="thread" ref={threadRef}>
            {p.chat.map((m, i) =>
              m.from === "you" ? (
                <div key={i} className="mine">
                  {m.text}
                </div>
              ) : (
                <div key={i}>
                  <div className="who">
                    <b>B</b>Bling
                  </div>
                  <div className="lead">{m.text}</div>
                </div>
              ),
            )}

            {/* The live prompt for this stage */}
            {!working && !error && p.stage === "interview" && currentQ && (
              <div>
                <div className="who">
                  <b>B</b>Bling
                </div>
                <p className="meta">
                  {currentQ.topic} · question {p.questions.indexOf(currentQ) + 1} of {p.questions.length}
                  {p.interviewDone ? "" : "+"}
                </p>
                <div className="q">{currentQ.question}</div>
                <div className="opts">
                  {currentQ.options.map((o, i) => (
                    <button key={i} className="opt" onClick={() => run({ action: "answer", questionId: currentQ.id, answer: o.label }, null)}>
                      <span className="k">{"ABC"[i]}</span>
                      <span>
                        <b>{o.label}</b>
                        <span>
                          {o.detail}
                          {o.breaksCategory ? " · breaks the category look" : ""}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="meta" style={{ marginTop: 8 }}>
                  Why this matters: {currentQ.why}
                </p>
              </div>
            )}
            {!working && !error && p.stage === "competitors" && p.competitors.length > 0 && !p.competitorsConfirmed && (
              <div>
                <div className="q">Are these the right ones?</div>
                <p className="meta" style={{ marginTop: 6 }}>
                  Remove any that don&apos;t fit, or add one by name below.
                </p>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  <button className="btn o" onClick={() => run({ action: "competitors_confirm" }, null)}>
                    Yes, use these {p.competitors.length}
                  </button>
                  <button className="btn l" onClick={() => run({ action: "competitors" }, "Searching again")}>
                    Search again
                  </button>
                </div>
              </div>
            )}
            {!working && !error && p.stage === "rulebook" && p.rulebook && (
              <div>
                <div className="q">Does this feel like {p.brand?.name ?? "you"}?</div>
                <p className="meta" style={{ marginTop: 6 }}>
                  Drag the sliders. The sample updates live. Nothing gets built until you approve.
                </p>
                <div className="gate">
                  <div>
                    <b>Gate 1 of 2</b>
                    <span>Approve your rulebook to start the build.</span>
                  </div>
                  <button className="btn o" onClick={() => run({ action: "approve_rulebook" }, "Planning your home page")}>
                    Approve rulebook
                  </button>
                </div>
              </div>
            )}
            {!working && !error && p.stage === "build" && p.sections.every((s) => s.options.length) && (
              <div>
                <div className="q">Pick the options you like.</div>
                <p className="meta" style={{ marginTop: 6 }}>
                  Choose a section on the right to compare its options, or ask for a change below.
                </p>
                <button className="btn o" style={{ marginTop: 10 }} onClick={() => run({ action: "to_review" }, null)}>
                  Looks good, review the page
                </button>
              </div>
            )}
            {!working && !error && p.stage === "review" && (
              <div>
                {pending ? (
                  <p className="meta">
                    Commenting on <b>{p.sections.find((s) => s.id === pending.sectionId)?.name}</b>
                    {pending.target ? `: "${pending.target.slice(0, 60)}"` : ""}
                  </p>
                ) : (
                  <p className="meta">Click anything on the page to comment on it.</p>
                )}
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  {p.comments.some((c) => c.status === "open") && (
                    <button className="btn" onClick={applyComments}>
                      Apply {p.comments.filter((c) => c.status === "open").length} comments
                    </button>
                  )}
                  {(!lastCritic || (lastCritic.verdict === "BLOCK" && p.critic.length < 3)) && (
                    <button className="btn l" onClick={criticLoop}>
                      {lastCritic ? "Run the Critic again" : "Run the Critic"}
                    </button>
                  )}
                  {lastCritic && lastCritic.verdict === "BLOCK" && p.critic.length >= 3 && p.handoff === "none" && (
                    <button className="btn l" onClick={() => run({ action: "handoff" }, null)}>
                      Send open items to a designer
                    </button>
                  )}
                  <button className="btn o" onClick={() => run({ action: "to_launch" }, "Writing your SEO and launch pack")}>
                    Send to launch
                  </button>
                </div>
              </div>
            )}
            {!working && !error && p.stage === "launch" && (
              <div>
                <div className="q">{p.launched ? "You're approved." : `Ready to go live with ${p.brand?.name ?? "your site"}?`}</div>
                {!p.launched && (
                  <div className="gate">
                    <div>
                      <b>Gate 2 of 2</b>
                      <span>Approve your finished site.</span>
                    </div>
                    <button className="btn o" onClick={() => run({ action: "go_live" }, null)}>
                      Approve
                    </button>
                  </div>
                )}
                <a className="btn l" style={{ marginTop: 10 }} href={`/api/projects/${p.id}/export`}>
                  Download site (.zip)
                </a>
              </div>
            )}

            {busy && (
              <div className="thinking" role="status">
                <span className="spin" />
                <span>
                  {busy}
                  {now - since > 3000 ? ` (${Math.round((now - since) / 1000)}s)` : ""}
                </span>
              </div>
            )}
            {error && (
              <div className="err" role="alert">
                {error.message}
                <div className="row">
                  <button className="btn s" onClick={error.retry}>
                    Try again
                  </button>
                  <button className="btn s l" onClick={() => setError(null)}>
                    Dismiss
                  </button>
                </div>
              </div>
            )}
          </div>
          <form
            className="comp"
            onSubmit={(e) => {
              e.preventDefault();
              submit(text);
            }}
          >
            <div className="inbox">
              <textarea
                rows={1}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit(text);
                  }
                }}
                placeholder={placeholder[p.stage]}
                aria-label="Message Bling"
                disabled={working}
              />
              <button className="send" aria-label="Send" disabled={working || !text.trim()}>
                ↑
              </button>
            </div>
          </form>
        </aside>

        <section className="canvas">
          {p.stage === "interview" && <Interview p={p} currentId={currentQ?.id} />}
          {p.stage === "competitors" && <Competitors p={p} onChange={setCompetitors} locked={working || p.competitorsConfirmed} />}
          {p.stage === "rulebook" && <Rulebook p={p} sampleHtml={sampleHtml} onSliders={setSliders} />}
          {p.stage === "build" && <Build p={p} html={previewHtml} selected={selected} onSelect={setSelected} onPick={(sid, i) => run({ action: "pick", sectionId: sid, index: i }, null)} working={working} />}
          {p.stage === "review" && (
            <Review
              p={p}
              html={previewHtml}
              working={working}
              onUpload={upload}
              onFill={() => run({ action: "fill_photos" }, "Placing photos on your page")}
              onSetFill={(slot, photoId) => run({ action: "set_fill", slot, photoId }, null)}
              onAnother={(slot) => run({ action: "stock_next", slot }, "Finding another photo")}
              onShot={(slot) => run({ action: "ai_photo", slot }, "Making a new photo with Higgsfield")}
              onRemove={(photoId) => run({ action: "remove_photo", photoId }, null)}
            />
          )}
          {p.stage === "launch" && <Launch p={p} />}
        </section>
      </div>
    </>
  );
}

/** Shrinks a photo in the browser to at most 2000px on the long side, as JPEG, before upload. */
async function shrink(f: File): Promise<{ file: File; w: number; h: number }> {
  try {
    const bmp = await createImageBitmap(f);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale);
    const h = Math.round(bmp.height * scale);
    if (scale === 1 && f.size < 1.5 * 1024 * 1024 && f.type === "image/jpeg") return { file: f, w, h };
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.86));
    if (!blob) return { file: f, w, h };
    return { file: new File([blob], f.name.replace(/\.[a-z0-9]+$/i, "") + ".jpg", { type: "image/jpeg" }), w, h };
  } catch {
    return { file: f, w: 0, h: 0 };
  }
}
