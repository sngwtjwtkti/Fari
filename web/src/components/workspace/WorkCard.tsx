"use client";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Logo";

export type WorkInfo = {
  kind: "concept" | "build" | "revise";
  label: string;                      // what Fari is doing right now
  pct: number | null;                 // 0-100, or null when the engine has not said yet
  steps: { t: number; label: string }[]; // everything done so far, oldest first
  since: string;                      // when the job was created (ISO)
};

const EXPECT: Record<WorkInfo["kind"], string> = {
  concept: "A concept takes about 20 seconds.",
  build: "A full, tested design takes a few minutes. You can close this: it keeps going, and the result will be here.",
  revise: "Changes and re-tests take a few minutes. You can close this: it keeps going.",
};
const TITLE: Record<WorkInfo["kind"], string> = { concept: "Sketching your concept", build: "Designing and testing it", revise: "Making your change" };

function clock(s: number) { const m = Math.floor(s / 60), r = Math.floor(s % 60); return `${m}:${String(r).padStart(2, "0")}`; }

// What the engine is doing, live: the current step, a real progress bar, every finished step ticked off, and how long it has been.
export function WorkCard({ w, big }: { w: WorkInfo; big?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const elapsed = Math.max(0, (now - new Date(w.since).getTime()) / 1000);
  const done = w.steps.slice(0, -1).slice(-5);
  const pct = w.pct ?? null;
  return (
    <div className={`work${big ? " work-big" : ""}`} role="status" aria-live="polite" aria-label={`${TITLE[w.kind]}. ${w.label}`}>
      <div className="work-head">
        <span className="work-mark" aria-hidden="true"><Mark size={big ? 40 : 22} className="folding" /></span>
        <div>
          <strong className="work-title">{TITLE[w.kind]}</strong>
          <span className="work-time num">{clock(elapsed)}</span>
        </div>
      </div>
      <div className={`work-bar${pct == null ? " indet" : ""}`} aria-hidden="true"><i style={pct == null ? undefined : { width: `${Math.max(4, pct)}%` }} /></div>
      <ul className="work-steps">
        {done.map((s) => (<li key={s.label + s.t} className="is-done"><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>{s.label}</li>))}
        <li className="is-now" key={w.label}><span className="work-pulse" aria-hidden="true" />{w.label}</li>
      </ul>
      <p className="work-note">{EXPECT[w.kind]}</p>
    </div>
  );
}
