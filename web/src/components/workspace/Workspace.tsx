"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mark, Logo } from "@/components/Logo";
import { ModelViewer } from "./ModelViewer";
import type { ProjectView, Stage } from "@/lib/types";
import "./workspace.css";

const STAGES: { key: Stage[]; label: string }[] = [
  { key: ["concept"], label: "Concept" },
  { key: ["designing"], label: "Design" },
  { key: ["checking"], label: "Proof" },
  { key: ["ready", "ordered"], label: "Ready to make" },
];

const money = (cents?: number) => (cents == null ? "" : `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

export function Workspace({ p, onSend, working, readOnlyNote }: {
  p: ProjectView; onSend?: (text: string) => Promise<boolean>; working?: string | null; readOnlyNote?: string;
}) {
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");
  const [img, setImg] = useState(0);
  const log = useRef<HTMLDivElement>(null);
  const stageIdx = STAGES.findIndex((s) => s.key.includes(p.stage));
  const passed = p.checks.filter((c) => c.pass).length;

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [p.messages.length, working]);

  async function send() {
    const t = draft.trim(); if (!t || !onSend) return;
    setDraft(""); setSendError("");
    const ok = await onSend(t);
    if (!ok) { setDraft(t); setSendError("Your message didn't send. Check your connection and press Send again."); }
  }

  return (
    <div className="ws">
      <header className="ws-top">
        <Link href="/make" aria-label="Your projects"><Logo size={24} /></Link>
        <h1 className="ws-title">{p.title}</h1>
        <ol className="ws-stages" aria-label="Progress">
          {STAGES.map((s, i) => (
            <li key={s.label} className={i < stageIdx ? "done" : i === stageIdx ? "now" : ""} aria-current={i === stageIdx ? "step" : undefined}>
              <span className="dot" />{s.label}
            </li>
          ))}
        </ol>
      </header>

      <div className="ws-body">
        <section className="talk" aria-label="Conversation with Fari">
          <div className="talk-log" ref={log}>
            {p.messages.map((m) => m.role === "user" ? (
              <p key={m.id} className="msg-user">{m.body}</p>
            ) : (
              <div key={m.id} className="msg-fari"><Mark size={18} className="msg-mark" /><p>{m.body}</p></div>
            ))}
            {working && <div className="msg-fari working" aria-live="polite"><Mark size={18} className="msg-mark folding" /><p>{working}</p></div>}
          </div>
          {onSend ? (
            <div className="talk-compose">
              <label htmlFor="say" className="sr-only">Message Fari</label>
              <textarea id="say" rows={2} value={draft} placeholder="Ask for a change, or ask anything"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <button className="btn btn-primary" onClick={send} disabled={!draft.trim()}>Send</button>
              {sendError && <p role="alert" className="compose-error">{sendError}</p>}
            </div>
          ) : (
            <div className="talk-readonly">
              <p>{readOnlyNote}</p>
              <Link href="/" className="btn btn-cobalt">Start your own</Link>
            </div>
          )}
        </section>

        <section className="bench" aria-label="Your design">
          {p.images.length > 0 ? (
            <figure className="look">
              <div className="look-main">
                <Image src={p.images[img].src} alt={p.images[img].alt} width={1400} height={1050} sizes="(max-width: 1000px) 100vw, 60vw" priority />
              </div>
              {p.images.length > 1 && (
                <div className="look-thumbs" role="group" aria-label="Views">
                  {p.images.map((im, i) => (
                    <button key={im.src} onClick={() => setImg(i)} aria-pressed={i === img} aria-label={`View ${i + 1}: ${im.alt}`}>
                      <Image src={im.src} alt="" width={140} height={105} />
                    </button>
                  ))}
                </div>
              )}
            </figure>
          ) : (
            <div className="look-empty"><Mark size={40} className="folding" /><p>{working ?? "Your concept will appear here."}</p></div>
          )}

          {p.model && (
            <div className="panel">
              <div className="panel-head"><h2>The real design in 3D</h2><span className="panel-aside">Drag to turn it</span></div>
              <ModelViewer src={p.model} label={`3D model of ${p.title}`} />
            </div>
          )}

          {p.checks.length > 0 && (
            <div className="panel">
              <div className="panel-head">
                <h2>Proof</h2>
                <span className={`badge ${passed === p.checks.length ? "pass" : "hold"}`}>{passed} of {p.checks.length} checks passed</span>
              </div>
              <ul className="proof">
                {p.checks.map((c) => (
                  <li key={c.name} className={c.pass ? "pass" : "hold"}>
                    <span className="tick" aria-label={c.pass ? "Passed" : "Not passed yet"}>{c.pass ? "✓" : "…"}</span>
                    <div className="proof-what"><strong>{c.name}</strong><span>{c.plain}</span></div>
                    <div className="proof-result num"><strong>{c.result}</strong>{c.detail && <span>{c.detail}</span>}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {p.parts.length > 0 && (
            <div className="panel">
              <div className="panel-head">
                <h2>Parts and price</h2>
                {p.price != null && <span className="price num">{money(p.price)}</span>}
                {p.price == null && p.priceLow != null && <span className="price num">{money(p.priceLow)} to {money(p.priceHigh)}</span>}
              </div>
              {p.priceNote && <p className="panel-note">{p.priceNote}</p>}
              <table className="parts">
                <thead><tr><th scope="col">Part</th><th scope="col" className="r">Qty</th><th scope="col" className="r">Each</th></tr></thead>
                <tbody>{p.parts.map((x) => <tr key={x.name}><td>{x.name}</td><td className="r num">{x.qty}</td><td className="r num">{x.unit}</td></tr>)}</tbody>
              </table>
              {p.buildSheet && <a className="btn btn-quiet sheet" href={p.buildSheet} download>Download the build sheet</a>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
