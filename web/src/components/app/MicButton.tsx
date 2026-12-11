"use client";
import { useEffect, useRef, useState } from "react";
import { track } from "@/lib/track";

type Rec = { lang: string; continuous: boolean; interimResults: boolean; start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };

// Talk instead of typing. Words appear in the box as you speak; tap again to stop.
export function MicButton({ value, onChange, size = 44 }: { value: string; onChange: (text: string) => void; size?: number }) {
  const [on, setOn] = useState(false);
  const [note, setNote] = useState("");
  const rec = useRef<Rec | null>(null);
  const base = useRef("");
  useEffect(() => () => rec.current?.abort(), []);

  function start() {
    const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
    const R = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!R) { setNote("Voice typing isn't available in this browser. Try Chrome or Safari."); setTimeout(() => setNote(""), 4000); return; }
    const r = new R();
    r.lang = navigator.language || "en-US"; r.continuous = true; r.interimResults = true;
    base.current = value ? value.replace(/\s*$/, " ") : "";
    let finals = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0].transcript;
        if (e.results[i].isFinal) finals += t; else interim += t;
      }
      onChange((base.current + finals + interim).replace(/\s+/g, " ").replace(/^\s/, ""));
    };
    r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { setNote("Allow the microphone to talk to Fari."); setTimeout(() => setNote(""), 4000); } };
    r.onend = () => { setOn(false); rec.current = null; };
    rec.current = r;
    try { r.start(); setOn(true); navigator.vibrate?.(10); track("voice_input_started"); } catch { setOn(false); }
  }
  const stop = () => { rec.current?.stop(); setOn(false); };

  return (
    <span className="mic-wrap">
      <button type="button" className={`mic${on ? " on" : ""}`} style={{ width: size, height: size }} onClick={on ? stop : start}
        aria-label={on ? "Stop voice typing" : "Talk instead of typing"} aria-pressed={on}>
        {on ? <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="4" y="4" width="8" height="8" rx="2" fill="currentColor" /></svg>
          : <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><rect x="7" y="2.5" width="6" height="10" rx="3" /><path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" /></svg>}
      </button>
      {note && <span className="mic-note" role="status">{note}</span>}
    </span>
  );
}
