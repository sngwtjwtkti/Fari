"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/Logo";
import { ProductStage } from "@/components/three/ProductStage";
import { sweepFor } from "@/components/three/sweep";
import "@/components/three/product.css";
import { MicButton } from "@/components/app/MicButton";
import "@/components/app/shell.css";
import type { ProjectView, Stage } from "@/lib/types";
import { WorkCard, type WorkInfo } from "./WorkCard";
import "./workspace.css";

const STAGES: { key: Stage[]; label: string }[] = [
  { key: ["concept"], label: "Concept" },
  { key: ["designing"], label: "Design" },
  { key: ["checking"], label: "Proof" },
  { key: ["ready", "ordered"], label: "Ready to make" },
];
type Pane = "talk" | "stage" | "proof" | "parts";
type Tab = "proof" | "parts" | "build";

const money = (cents?: number) => (cents == null ? "" : `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);

export type WorkspaceActions = { order?: React.ReactNode; designIt?: React.ReactNode; upgrade?: React.ReactNode; files?: { label: string; note: string; href: string }[]; menu?: React.ReactNode };

export function Workspace({ p, onSend, working, work, readOnlyNote, actions }: {
  p: ProjectView; onSend?: (text: string) => Promise<boolean>; working?: string | null; work?: WorkInfo | null; readOnlyNote?: string; actions?: WorkspaceActions;
}) {
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState("");
  const [picked, setView] = useState<"3d" | "photos" | null>(null);
  const view = picked ?? (p.model ? "3d" : "photos");
  const sweep = sweepFor(p.id === "demo" ? "sunseeker-demo" : p.id);
  const [img, setImg] = useState(0);
  const [tab, setTab] = useState<Tab>("proof");
  const [pane, setPane] = useState<Pane>("stage");
  const log = useRef<HTMLDivElement>(null);
  const stageIdx = Math.max(0, STAGES.findIndex((s) => s.key.includes(p.stage)));
  const passed = p.checks.filter((c) => c.pass).length;
  const allPass = p.checks.length > 0 && passed === p.checks.length;
  const hasVisual = p.images.length > 0 || !!p.model;
  const price = p.price != null ? money(p.price) : p.priceLow != null ? `${money(p.priceLow)} to ${money(p.priceHigh)}` : null;

  useEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight, behavior: "smooth" }); }, [p.messages.length, working, work?.label]);

  async function send() {
    const t = draft.trim(); if (!t || !onSend) return;
    setDraft(""); setSendError("");
    const ok = await onSend(t);
    if (!ok) { setDraft(t); setSendError("Your message didn't send. Check your connection and press Send again."); }
  }

  const go = (t: Tab) => { setTab(t); setPane(t === "parts" || t === "build" ? "parts" : "proof"); };

  return (
    <div className="ws" data-pane={pane}>
      {/* ── Top bar ── */}
      <header className="ws-top">
        <Link href="/make" className="ws-home" aria-label="Back to your studio">
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3.5 5.5 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </Link>
        <div className="ws-id">
          <h1 className="ws-title">{p.title}</h1>
          <ol className="rail" aria-label={`Progress: ${STAGES[stageIdx].label}`}>
            {STAGES.map((s, i) => (
              <li key={s.label} className={i < stageIdx ? "done" : i === stageIdx ? "now" : ""} aria-current={i === stageIdx ? "step" : undefined}>
                <span className="rail-bar" /><span className="rail-label">{s.label}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="ws-actions">
          {price && <span className="ws-price num"><span>Price</span>{price}</span>}
          {actions?.menu}
          {actions?.order ?? <button className="btn btn-signal btn-s" disabled title="Ordering opens once the design passes every check">Order</button>}
        </div>
      </header>

      {/* ── Mobile pane switcher ── */}
      <nav className="ws-panes" aria-label="Sections">
        {([["talk", "Chat"], ["stage", "Design"], ["proof", "Proof"], ["parts", "Parts"]] as [Pane, string][]).map(([k, label]) => (
          <button key={k} aria-pressed={pane === k} onClick={() => { setPane(k); if (k === "proof") setTab("proof"); if (k === "parts") setTab("parts"); }}>{label}</button>
        ))}
      </nav>

      <div className="ws-body">
        {/* ── Conversation ── */}
        <section className="talk" aria-label="Conversation with Fari">
          <div className="talk-log" ref={log}>
            {p.messages.map((m) => m.role === "user" ? (
              <p key={m.id} className="msg-user">{m.body}</p>
            ) : (
              <div key={m.id} className={`msg-fari${m.kind === "upgrade" ? " msg-upgrade" : ""}`}>
                <span className="msg-who"><Mark size={14} />Fari</span>
                <p>{m.body}</p>
                {m.kind === "upgrade" && actions?.upgrade}
              </div>
            ))}
            {p.stage === "concept" && !working && actions?.designIt}
            {work ? <WorkCard w={work} /> : working && (
              <div className="msg-fari msg-working" aria-live="polite">
                <span className="msg-who"><Mark size={14} className="folding" />Fari is working</span>
                <p>{working}</p>
                <span className="dots" aria-hidden="true"><i /><i /><i /></span>
              </div>
            )}
          </div>
          {onSend ? (
            <div className="compose">
              <label htmlFor="say" className="sr-only">Message Fari</label>
              <textarea id="say" rows={2} enterKeyHint="send" value={draft} placeholder="Ask for a change, or ask anything"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
              <span className="compose-mic"><MicButton value={draft} onChange={setDraft} size={38} /></span>
              <button className="compose-send" onClick={send} disabled={!draft.trim()} aria-label="Send">
                <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><path d="M10 16V4M4.5 9.5 10 4l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              {sendError && <p role="alert" className="compose-error">{sendError}</p>}
            </div>
          ) : (
            <div className="talk-readonly">
              <p>{readOnlyNote}</p>
              <Link href="/" className="btn btn-brand btn-s">Start your own</Link>
            </div>
          )}
        </section>

        {/* ── Stage: the thing itself ── */}
        <section className="stage sweep" aria-label="Your design" style={{ ["--wall" as string]: sweep.wall, ["--floor" as string]: sweep.floor }}>
          {hasVisual ? (
            <>
              <div className="stage-tools">
                <div className="seg" role="group" aria-label="View">
                  {p.model && <button aria-pressed={view === "3d"} onClick={() => setView("3d")}>3D</button>}
                  {p.images.length > 0 && <button aria-pressed={view === "photos"} onClick={() => setView("photos")}>Engineering renders</button>}
                </div>
                {view === "3d" && <span className="stage-hint">Drag to turn it. Scroll to zoom.</span>}
              </div>
              <div className="stage-canvas">
                {view === "3d" && p.model ? (
                  <ProductStage src={p.model} sweep={sweep} label={`3D model of ${p.title}. Drag to turn it.`} />
                ) : (
                  <Image key={p.images[img]?.src} className="stage-img" src={p.images[img].src} alt={p.images[img].alt} fill sizes="(max-width: 1100px) 100vw, 55vw" priority />
                )}
              </div>
              <div className="stage-foot">
                {view === "photos" && p.images.length > 1 ? (
                  <div className="film" role="group" aria-label="Renders">
                    {p.images.map((im, i) => (
                      <button key={im.src} onClick={() => setImg(i)} aria-pressed={i === img} aria-label={`Render ${i + 1}: ${im.alt}`}>
                        <Image src={im.src} alt="" width={120} height={90} />
                      </button>
                    ))}
                  </div>
                ) : <span />}
                {p.checks.length > 0 && (
                  <button className={`stage-badge ${allPass ? "pass" : "hold"}`} onClick={() => go("proof")}>
                    <span className="stage-badge-dot" />{allPass ? "Proven" : "Being proven"}<span className="num">{passed}/{p.checks.length}</span>
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="stage-empty">
              {work ? <WorkCard w={work} big /> : <>
                <div className="fold-anim" aria-hidden="true"><Mark size={64} className="folding" /></div>
                <p>{working ?? "Your design will appear here."}</p>
              </>}
            </div>
          )}
        </section>

        {/* ── Inspector ── */}
        <aside className="inspect" aria-label="Details">
          <div className="tabs" role="tablist" aria-label="Details">
            {([["proof", "Proof"], ["parts", "Parts"], ["build", "Build"]] as [Tab, string][]).map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} id={`t-${k}`} aria-controls={`p-${k}`} onClick={() => go(k)}>
                {label}{k === "proof" && p.checks.length > 0 && <span className={`tab-count ${allPass ? "pass" : ""}`}>{passed}/{p.checks.length}</span>}
              </button>
            ))}
          </div>

          <div className="inspect-body">
            {tab === "proof" && (
              <div role="tabpanel" id="p-proof" aria-labelledby="t-proof">
                {p.checks.length === 0 ? (
                  <Empty title="No tests yet" body="Every check runs on the real design, with its own firmware, before Fari shows it to you. Results land here." />
                ) : (
                  <>
                    <div className={`score ${allPass ? "pass" : "hold"}`}>
                      <div className="score-ring" aria-hidden="true">
                        <svg viewBox="0 0 100 100">{p.checks.map((c, i) => {
                          const n = p.checks.length, gap = 3, len = 2 * Math.PI * 42, seg = len / n;
                          return <circle key={c.name} cx="50" cy="50" r="42" className={c.pass ? "on" : ""} strokeDasharray={`${seg - gap} ${len - seg + gap}`} strokeDashoffset={-i * seg} />;
                        })}</svg>
                        <strong className="num">{passed}<small>/{p.checks.length}</small></strong>
                      </div>
                      <div>
                        <h2>{allPass ? "Every check passed" : `${passed} of ${p.checks.length} checks passed`}</h2>
                        <p>{allPass ? "Tested in simulation on the real design, before anything is made." : "Fari is still fixing and re-testing. You only get a design once it all passes."}</p>
                      </div>
                    </div>
                    <ul className="checks">
                      {p.checks.map((c) => (
                        <li key={c.name} className={c.pass ? "pass" : "hold"}>
                          <span className="check-icon" aria-label={c.pass ? "Passed" : "Not passed yet"}>
                            {c.pass ? <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg> : <span className="check-wait" />}
                          </span>
                          <div className="check-main">
                            <strong className="check-name">{c.name}</strong>
                            {!/^pass(ed)?$/i.test(c.result) && <span className="check-result num">{c.result}</span>}
                            <span className="check-how">{c.plain}{c.detail ? `. ${c.detail}.` : "."}</span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}

            {tab === "parts" && (
              <div role="tabpanel" id="p-parts" aria-labelledby="t-parts">
                {price && (
                  <div className="total">
                    <span>{p.price != null ? "Parts priced so far" : "Expected price"}</span>
                    <strong className="num">{price}</strong>
                    {p.priceNote && <p>{p.priceNote}</p>}
                  </div>
                )}
                {p.parts.length === 0 ? (
                  <Empty title="No parts yet" body="Once the design is tested, every part is listed here with where it comes from and what it costs." />
                ) : (
                  <ul className="parts">
                    {p.parts.map((x) => (
                      <li key={x.name}>
                        <span className="part-qty num">{x.qty}×</span>
                        <span className="part-name">{x.name}</span>
                        <span className={`part-cost num ${/pending/.test(x.unit) ? "pending" : ""}`}>{x.unit}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {tab === "build" && (
              <div role="tabpanel" id="p-build" aria-labelledby="t-build">
                {actions?.files?.length ? actions.files.map((f) => (
                  <a key={f.label} className="file" href={f.href} download target="_blank" rel="noreferrer">
                    <span className="file-icon" aria-hidden="true"><Mark size={20} tone="white" /></span>
                    <span className="file-text"><strong>{f.label}</strong><span>{f.note}</span></span>
                    <span className="file-get">Download</span>
                  </a>
                )) : p.buildSheet ? (
                  <a className="file" href={p.buildSheet} download>
                    <span className="file-icon" aria-hidden="true"><Mark size={20} tone="white" /></span>
                    <span className="file-text"><strong>Build sheet</strong><span>Parts, wiring, test results and assembly steps</span></span>
                    <span className="file-get">Download</span>
                  </a>
                ) : (
                  <Empty title="No build sheet yet" body="When the design passes every check, Fari writes the full build sheet: parts, wiring, test results and how to put it together." />
                )}
                <ol className="next">
                  <li className={stageIdx >= 3 ? "done" : ""}><strong>Design proven</strong><span>Every check passes in simulation.</span></li>
                  <li><strong>Quotes</strong><span>Printing and assembly are priced with real suppliers.</span></li>
                  <li><strong>Made and shipped</strong><span>You order, it is built, tested on the bench and sent to you.</span></li>
                </ol>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Empty({ title, body }: { title: string; body: string }) {
  return <div className="empty"><Mark size={22} /><strong>{title}</strong><p>{body}</p></div>;
}
