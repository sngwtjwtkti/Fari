"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { openAuth } from "@/lib/authSheet";

const EXAMPLES = [
  "A plant pot that drives itself into the sun and waters the plant",
  "A cat feeder that only opens for the cat whose turn it is",
  "A door sign that shows if I'm in a meeting and lasts months per charge",
  "A bedside lamp that wakes my kid with a sunrise at 7",
];

// Other parts of the page can hand an idea to the prompt: window.dispatchEvent(new CustomEvent("fari:idea", { detail: text }))
export function PromptBox() {
  const [text, setText] = useState("");
  const [hint, setHint] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [flash, setFlash] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();

  useEffect(() => {
    const id = setInterval(() => setHint((h) => (h + 1) % EXAMPLES.length), 3600);
    const onIdea = (e: Event) => {
      const t = (e as CustomEvent<string>).detail;
      setText(t); setError(""); setFlash(true); setTimeout(() => setFlash(false), 900);
      ta.current?.focus({ preventScroll: true });
    };
    window.addEventListener("fari:idea", onIdea);
    const fromUrl = new URLSearchParams(location.search).get("idea");
    if (fromUrl) { setText(fromUrl.slice(0, 2000)); history.replaceState(null, "", location.pathname + location.hash); }
    return () => { clearInterval(id); window.removeEventListener("fari:idea", onIdea); };
  }, []);

  async function make() {
    const brief = text.trim();
    if (brief.length < 8) { setError("Describe your thing in a sentence or two first."); ta.current?.focus(); return; }
    setBusy(true); setError("");
    const { data: { user } } = await supabaseBrowser().auth.getUser();
    if (!user) {
      sessionStorage.setItem("fari:brief", brief);
      setBusy(false);
      openAuth({ mode: "signup", next: "/make/new", note: "Your idea is saved. Make a free account and Fari starts on it right away." });
      return;
    }
    const r = await fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) });
    if (!r.ok) { setBusy(false); setError("Your project didn't start. Check your connection and press Make it again."); return; }
    const { id } = await r.json();
    router.push(`/make/${id}`);
  }

  return (
    <div className={`prompt${flash ? " prompt-flash" : ""}`}>
      <span className="prompt-fold" aria-hidden="true" />
      <label htmlFor="brief" className="sr-only">Describe what you want to make</label>
      <textarea
        id="brief" ref={ta} value={text} rows={3} maxLength={2000}
        onChange={(e) => { setText(e.target.value); if (error) setError(""); }}
        onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) make(); }}
        placeholder={EXAMPLES[hint]}
      />
      <div className="prompt-bar">
        <span className="prompt-note">
          {error ? <span role="alert" className="prompt-error">{error}</span> : <>Any object, electronics included. <kbd>⌘</kbd><kbd>Enter</kbd> to start.</>}
        </span>
        <button className="btn btn-cobalt" onClick={make} disabled={busy}>{busy ? "Starting…" : "Make it"}<span className="fold-key" aria-hidden="true" /></button>
      </div>
    </div>
  );
}

export function IdeaButton({ text, children, className }: { text: string; children: React.ReactNode; className?: string }) {
  return (
    <button className={className} onClick={() => {
      window.dispatchEvent(new CustomEvent("fari:idea", { detail: text }));
      document.getElementById("top")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }}>{children}</button>
  );
}
