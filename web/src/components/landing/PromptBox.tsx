"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

const EXAMPLES = [
  "A plant pot that drives itself into the sun and waters the plant",
  "A cat feeder that only opens for the cat whose turn it is",
  "A door sign that shows if I'm in a meeting and lasts months per charge",
  "A coaster that keeps my drink cold and reminds me to drink",
];

export function PromptBox() {
  const [text, setText] = useState("");
  const [hint, setHint] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const ta = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => setHint((h) => (h + 1) % EXAMPLES.length), 3800);
    return () => clearInterval(id);
  }, []);

  async function make() {
    const brief = text.trim();
    if (brief.length < 8) { setError("Describe your thing in a sentence or two first."); ta.current?.focus(); return; }
    setBusy(true); setError("");
    const { data: { user } } = await supabaseBrowser().auth.getUser();
    if (!user) {
      sessionStorage.setItem("fari:brief", brief);
      router.push("/signin?next=/make/new");
      return;
    }
    const r = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) });
    if (!r.ok) { setBusy(false); setError("Couldn't start your project. Check your connection and press Make it again."); return; }
    const { id } = await r.json();
    router.push(`/make/${id}`);
  }

  return (
    <div className="prompt">
      <span className="prompt-fold" aria-hidden="true" />
      <label htmlFor="brief" className="sr-only">Describe what you want to make</label>
      <textarea
        id="brief" ref={ta} value={text} rows={3} maxLength={2000}
        onChange={(e) => { setText(e.target.value); if (error) setError(""); }}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) make(); }}
        placeholder={EXAMPLES[hint]}
      />
      <div className="prompt-bar">
        <span className="prompt-note">{error ? <span role="alert" className="prompt-error">{error}</span> : "Any object. Electronics welcome."}</span>
        <button className="btn btn-cobalt" onClick={make} disabled={busy}>{busy ? "Starting…" : "Make it"}</button>
      </div>
      <div className="prompt-examples">
        {EXAMPLES.slice(0, 3).map((e) => (
          <button key={e} className="chip" onClick={() => { setText(e); ta.current?.focus(); }}>{e}</button>
        ))}
      </div>
    </div>
  );
}
