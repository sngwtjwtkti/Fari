"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/content/ideas";
import { TINT } from "@/components/site/Drawing";
import { Mark } from "@/components/Logo";
import { MicButton } from "../MicButton";
import { FilmCarousel } from "./FilmCarousel";
import { track } from "@/lib/track";
import type { Film } from "@/lib/films";

const ALL = CATEGORIES.flatMap((c) => c.ideas.map((text) => ({ text, cat: c.slug })));
const MIX = CATEGORIES.flatMap((c) => c.ideas.slice(0, 2).map((text) => ({ text, cat: c.slug })));
const TEASE = ["a lamp that floats", "a ring that feels your heartbeat", "a cat feeder with face ID", "a speaker made of liquid metal", "a clock inside a glass cube"];

// The placeholder types out wild examples until you start typing.
function useTease(paused: boolean) {
  const [text, setText] = useState("");
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) { setText(TEASE[0]); return; }
    let i = 0, n = 0, dir = 1, t: ReturnType<typeof setTimeout>;
    const step = () => {
      const w = TEASE[i];
      n += dir; setText(w.slice(0, n));
      if (dir > 0 && n === w.length) { dir = -1; t = setTimeout(step, 1800); return; }
      if (dir < 0 && n === 0) { dir = 1; i = (i + 1) % TEASE.length; }
      t = setTimeout(step, dir > 0 ? 55 : 22);
    };
    t = setTimeout(step, 600);
    return () => clearTimeout(t);
  }, [paused]);
  return text;
}

export function Home({ name, left, plan }: { name: string; left: number; plan: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [focus, setFocus] = useState(false);
  const [plus, setPlus] = useState(false);
  const [cat, setCat] = useState("all");
  const ta = useRef<HTMLTextAreaElement>(null);
  const ask = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const tease = useTease(focus || !!text);
  const first = name.split(" ")[0] || "there";

  const grow = () => { const t = ta.current; if (t) { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight, 200)}px`; } };
  const set = (v: string) => { setText(v); setError(""); requestAnimationFrame(grow); };
  const toAsk = (v?: string) => {
    if (v !== undefined) set(v);
    ask.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => ta.current?.focus({ preventScroll: true }), 380);
  };

  async function make() {
    const brief = text.trim();
    if (brief.length < 8) { setError("Tell Fari a little more: what it does, and for who."); ta.current?.focus(); return; }
    setBusy(true); setError(""); navigator.vibrate?.(8);
    track("idea_submitted", { length: brief.length });
    const r = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) });
    if (!r.ok) { setBusy(false); setError((await r.json().catch(() => ({}))).error || "That didn't start. Try again."); return; }
    router.push(`/make/${(await r.json()).id}`);
  }
  const surprise = () => { const r = ALL[Math.floor(Math.random() * ALL.length)]; track("surprise_me"); toAsk(r.text); setPlus(false); };
  const pickFilm = (f: Film) => { track("film_picked", { film: f.id }); toAsk(f.brief); };
  const list = cat === "all" ? MIX : (CATEGORIES.find((c) => c.slug === cat)?.ideas ?? []).map((t) => ({ text: t, cat }));

  return (
    <main className="h">
      <header className="h-top">
        <Link href="/profile" className="h-me" aria-label="Your profile">{first.slice(0, 1).toUpperCase()}</Link>
        <div className="h-mark" aria-hidden="true"><span className="h-orbit" /><span className="h-orbit b" /><Mark size={44} tone="white" /></div>
        <Link href="/profile/plan" className="h-left">{plan === "free" ? "Free" : <><b className="num">{left}</b> left</>}</Link>
      </header>

      <div className="h-sheet">
        <h1 className="h-hello"><span>Hey there, </span>{first}</h1>
        <Link href="/changelog" className="h-news"><b>New</b>Order straight from your design<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>

        <div className={`ask${focus ? " focus" : ""}`} ref={ask}>
          <label htmlFor="ask" className="sr-only">Describe what you want to make</label>
          <textarea id="ask" ref={ta} value={text} rows={3} maxLength={2000} enterKeyHint="go"
            placeholder={`Ask Fari for ${tease}`}
            onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); make(); } }} />
          <div className="ask-bar">
            <MicButton value={text} onChange={set} size={40} />
            <span className="ask-plus-wrap">
              <button type="button" className="ask-plus" aria-label="More ways to start" aria-expanded={plus} onClick={() => setPlus((p) => !p)}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3.5v11M3.5 9h11" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>
              </button>
              {plus && (
                <span className="ask-menu" role="menu">
                  <button role="menuitem" onClick={surprise}><i>🎲</i>Surprise me</button>
                  <button role="menuitem" onClick={() => { setPlus(false); document.getElementById("ideas")?.scrollIntoView({ behavior: "smooth" }); }}><i>💡</i>Browse ideas</button>
                  <Link role="menuitem" href="/creations" onClick={() => setPlus(false)}><i>🧩</i>Keep working on one</Link>
                </span>
              )}
            </span>
            <span className="ask-free">Concepts are free</span>
            <button className="ask-go" onClick={make} disabled={busy || !text.trim()} aria-label="Make it">
              {busy ? <i className="pstage-spin" /> : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="ask-err">{error}</p>}

        <FilmCarousel onPick={pickFilm} />

        <nav className="quick" aria-label="Quick starts">
          <button onClick={() => toAsk()}><span style={{ background: "var(--lilac-w)" }}>✍️</span>Describe</button>
          <button onClick={() => { toAsk(); setTimeout(() => (document.querySelector(".ask .mic") as HTMLButtonElement | null)?.click(), 420); }}><span style={{ background: "var(--pink-w)" }}>🎙️</span>Talk it out</button>
          <button onClick={surprise}><span style={{ background: "var(--sun-w)" }}>🎲</span>Surprise me</button>
          <Link href="/creations"><span style={{ background: "var(--mint-w)" }}>🧩</span>My things</Link>
        </nav>

        <section className="recs" id="ideas" aria-labelledby="recs-h">
          <h2 id="recs-h">Ideas to start from</h2>
          <div className="recs-cats" role="tablist" aria-label="Kinds of things">
            {[{ slug: "all", name: "For you" }, ...CATEGORIES].map((c) => (
              <button key={c.slug} role="tab" aria-selected={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>
            ))}
          </div>
          <ul className="recs-list">
            {list.map((r) => (
              <li key={r.text}>
                <button className="rec" onClick={() => { track("idea_recommendation_used", { category: r.cat }); toAsk(r.text); }}>
                  <span className="rec-art" style={{ background: TINT[r.cat] }}><Image src={`/objects/${r.cat}.webp`} alt="" width={160} height={160} sizes="80px" /></span>
                  <span className="rec-text">{r.text}</span>
                  <svg className="rec-go" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14V4M4.8 8.2 9 4l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
