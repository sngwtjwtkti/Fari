"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

const SPARKS = ["A night light that turns green when it's okay to get up", "A coffee scale that tells me when to stop pouring", "A cat feeder that only opens for the cat whose turn it is"];

// The first thing in the app: say what should exist.
export function NewIdea({ name }: { name: string }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  async function make() {
    const brief = text.trim();
    if (brief.length < 8) { setError("Describe your thing in a sentence or two."); ta.current?.focus(); return; }
    setBusy(true); setError("");
    const r = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) });
    if (!r.ok) { setBusy(false); setError((await r.json().catch(() => ({}))).error || "That didn't start. Try again."); return; }
    router.push(`/make/${(await r.json()).id}`);
  }
  const first = name.split(" ")[0];
  return (
    <section className="hello" id="new">
      <h1 className="display">What should exist{first ? `, ${first}` : ""}?</h1>
      <div className="prompt">
        <label htmlFor="newidea" className="sr-only">Describe what you want to make</label>
        <textarea id="newidea" ref={ta} value={text} rows={2} maxLength={2000} placeholder="Describe it like you'd tell a friend. What does it do, and for who?"
          onChange={(e) => { setText(e.target.value); setError(""); e.target.style.height = "auto"; e.target.style.height = `${Math.min(e.target.scrollHeight, 220)}px`; }}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); make(); } }} />
        <div className="prompt-bar">
          <span className="prompt-hint">Concepts are free. Enter to start.</span>
          <button className="btn btn-brand prompt-go" onClick={make} disabled={busy}>
            {busy ? "Starting…" : "Make it"}
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
        </div>
      </div>
      {error && <p role="alert" className="prompt-err">{error}</p>}
      <div className="sparks"><span>Try</span>{SPARKS.map((s) => <button key={s} type="button" onClick={() => { setText(s); ta.current?.focus(); }}>{s}</button>)}</div>
    </section>
  );
}
