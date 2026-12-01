"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const EXAMPLES: [string, string][] = [
  ["Skincare brand", "We make a 3 step skincare routine for people with sensitive skin, sold online across India. We want a site that feels calm and clinical and gets people to buy the starter kit."],
  ["B2B software", "We built a tool that lets finance teams close their books in 3 days instead of 10. Our buyers are CFOs at 200 to 2000 person companies. We want demo bookings."],
  ["Coffee roaster", "We roast single estate coffee from Chikmagalur and sell cold brew to busy professionals in Bangalore and Mumbai. We want a site that feels premium and gets people to try a 6 bottle trial pack."],
  ["Manufacturing", "We are Kavi Precision, a CNC machining shop in Pune making parts for EV and aerospace companies. We want RFQs from engineering managers."],
  ["Clinic", "We run two physiotherapy clinics in Delhi for sports injuries. We want people to book a first assessment online."],
];

type Recent = { id: string; prompt: string; stage: string; updatedAt: string; brand: { name: string } | null };

export default function Start() {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [recent, setRecent] = useState<Recent[]>([]);
  const [demo, setDemo] = useState(false);

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => {
        setRecent(d.projects ?? []);
        setDemo(!!d.demo);
      })
      .catch(() => {});
  }, []);

  async function go() {
    setBusy(true);
    setErr("");
    try {
      const r = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error?.message ?? "Could not start");
      router.push(`/p/${d.project.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not start");
      setBusy(false);
    }
  }

  return (
    <>
      <header className="top">
        <a className="brand" href="/">
          <span>
            Bling<span className="dot" />
          </span>
        </a>
      </header>
      <main className="start">
        <div className="eyebrow">NEW SITE</div>
        <h1>Tell us about your brand.</h1>
        <p className="sub">Say it the way you&apos;d tell a friend. Bling asks the rest, one question at a time.</p>
        {demo && (
          <p className="banner">
            Demo mode: no Claude API key is set, so Bling uses a simple stand in. Add ANTHROPIC_API_KEY to get real questions, research and design.
          </p>
        )}
        <form
          className="startbox"
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && prompt.trim().length >= 12) go();
          }}
        >
          <label htmlFor="prompt" className="meta">
            What do you sell, to whom, and what should the site get people to do?
          </label>
          <textarea id="prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="We roast single estate coffee and sell cold brew to busy professionals..." autoFocus />
          <div className="row">
            <span className="meta">You can add your current site link in the text.</span>
            <button className="btn o" disabled={busy || prompt.trim().length < 12}>
              {busy ? "Starting..." : "Start my site"}
            </button>
          </div>
          {err && <p className="meta" style={{ color: "var(--bad)", marginTop: 8 }}>{err}</p>}
        </form>
        <p className="meta">Or start from an example</p>
        <div className="chips">
          {EXAMPLES.map(([k, v]) => (
            <button key={k} type="button" className="chip" onClick={() => setPrompt(v)}>
              {k}
            </button>
          ))}
        </div>
        <div className="trio">
          <div>
            <b>Questions that fit you</b>Every question is written for your brand. Most take one tap.
          </div>
          <div>
            <b>You approve twice</b>Your brand rulebook, then your finished site.
          </div>
          <div>
            <b>Built for search</b>SEO tags, schema and llms.txt come with every site.
          </div>
        </div>
        {recent.length > 0 && (
          <div className="recent">
            <div className="ptitle">Your sites</div>
            {recent.map((r) => (
              <a key={r.id} href={`/p/${r.id}`}>
                <b>{r.brand?.name ?? "New site"}</b>
                <span>
                  {r.stage} · {r.prompt.slice(0, 70)}
                </span>
              </a>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
