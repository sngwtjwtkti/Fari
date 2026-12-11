"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/content/ideas";
import { TINT } from "@/components/site/Drawing";
import { MicButton } from "./MicButton";
import { track } from "@/lib/track";

const MIX = CATEGORIES.flatMap((c) => c.ideas.slice(0, 2).map((text) => ({ text, cat: c.slug }))).sort((a, b) => a.text.length % 3 - b.text.length % 3);

// Home: say what should exist, or start from an idea below.
export function HomeComposer({ name }: { name: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cat, setCat] = useState("all");
  const ta = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const first = name.split(" ")[0];

  const grow = () => { const t = ta.current; if (t) { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight, 220)}px`; } };
  const set = (v: string) => { setText(v); setError(""); requestAnimationFrame(grow); };

  async function make() {
    const brief = text.trim();
    if (brief.length < 8) { setError("Describe your thing in a sentence or two."); ta.current?.focus(); return; }
    setBusy(true); setError("");
    track("idea_submitted", { length: brief.length });
    const r = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) });
    if (!r.ok) { setBusy(false); setError((await r.json().catch(() => ({}))).error || "That didn't start. Try again."); return; }
    router.push(`/make/${(await r.json()).id}`);
  }
  function pick(idea: string, c: string) {
    set(idea); track("idea_recommendation_used", { category: c });
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => ta.current?.focus({ preventScroll: true }), 350);
  }
  const list = cat === "all" ? MIX : (CATEGORIES.find((c) => c.slug === cat)?.ideas ?? []).map((t) => ({ text: t, cat }));

  return (
    <>
      <section className="hello" id="new">
        <h1 className="display">What should exist{first ? `, ${first}` : ""}?</h1>
        <div className="prompt">
          <label htmlFor="newidea" className="sr-only">Describe what you want to make</label>
          <textarea id="newidea" ref={ta} value={text} rows={2} maxLength={2000} enterKeyHint="go"
            placeholder="Describe it like you'd tell a friend. What does it do, and for who?"
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); make(); } }} />
          <div className="prompt-bar">
            <span className="prompt-hint">Concepts are free.</span>
            <div className="prompt-acts">
              <MicButton value={text} onChange={set} />
              <button className="prompt-go" onClick={make} disabled={busy || !text.trim()} aria-label="Make it">
                {busy ? <i className="pstage-spin" /> : <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </button>
            </div>
          </div>
        </div>
        {error && <p role="alert" className="prompt-err">{error}</p>}
      </section>

      <section className="recs" aria-labelledby="recs-h">
        <h2 id="recs-h">Ideas to start from</h2>
        <div className="recs-cats" role="tablist" aria-label="Kinds of things">
          {[{ slug: "all", name: "For you" }, ...CATEGORIES].map((c) => (
            <button key={c.slug} role="tab" aria-selected={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>
          ))}
        </div>
        <ul className="recs-list">
          {list.map((r) => (
            <li key={r.text}>
              <button className="rec" onClick={() => pick(r.text, r.cat)}>
                <span className="rec-art" style={{ background: TINT[r.cat] }}><Image src={`/objects/${r.cat}.webp`} alt="" width={160} height={160} sizes="80px" /></span>
                <span className="rec-text">{r.text}</span>
                <svg className="rec-go" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 14V4M4.8 8.2 9 4l4.2 4.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
