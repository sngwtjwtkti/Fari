"use client";
import { useEffect, useRef, useState } from "react";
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
  const [hello, setHello] = useState("Hi");
  useEffect(() => { const h = new Date().getHours(); setHello(h < 5 ? "Up late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"); }, []);
  return (
    <section className="newbox" id="new">
      <h2 className="display">{hello}, {name.split(" ")[0]}. What should exist?</h2>
      <label htmlFor="newidea" className="sr-only">Describe what you want to make</label>
      <textarea id="newidea" ref={ta} value={text} rows={3} maxLength={2000} placeholder="Describe your thing, like you'd tell a friend…"
        onChange={(e) => { setText(e.target.value); setError(""); }}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) make(); }} />
      <div className="newbox-bar">
        <div className="newbox-chips">{SPARKS.map((s) => <button key={s} type="button" onClick={() => { setText(s); ta.current?.focus(); }}>{s}</button>)}</div>
        <button className="btn btn-brand" onClick={make} disabled={busy}>{busy ? "Starting…" : "Make it"}</button>
      </div>
      {error && <p role="alert" className="newbox-err">{error}</p>}
    </section>
  );
}
