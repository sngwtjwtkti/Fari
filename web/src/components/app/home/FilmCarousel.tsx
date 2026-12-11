"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { FILMS, type Film } from "@/lib/films";

// Wild things, as films. The card in view plays; the rest wait. Titles set themselves letter by letter.
export function FilmCarousel({ onPick }: { onPick: (f: Film) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const [seen, setSeen] = useState(false);
  const box = useRef<HTMLElement>(null);

  // films only play while the row is on screen, so nothing runs ahead while you read the top
  useEffect(() => {
    const el = box.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = track.current; if (!el) return;
    const wide = matchMedia("(min-width: 901px)");
    const io = new IntersectionObserver((es) => {
      for (const e of es) {
        const v = e.target.querySelector("video");
        // on a big screen every card in view plays; on a phone only the centred one
        if (wide.matches && v) { if (e.isIntersecting) { v.loop = true; v.play().catch(() => {}); } else v.pause(); continue; }
        if (e.isIntersecting && e.intersectionRatio > 0.6) setActive(Number((e.target as HTMLElement).dataset.i));
      }
    }, { root: el, threshold: [0.6] });
    el.querySelectorAll(".film").forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (matchMedia("(min-width: 901px)").matches) return;
    track.current?.querySelectorAll("video").forEach((v, i) => {
      if (i === active && seen) { if (v.ended) v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
    });
  }, [active, seen]);
  useEffect(() => { if (!seen) track.current?.querySelectorAll("video").forEach((v) => v.pause()); }, [seen]);

  const go = useCallback((i: number) => {
    const el = track.current; if (!el) return;
    const card = el.children[i] as HTMLElement | undefined;
    if (card) el.scrollTo({ left: card.offsetLeft - el.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: "smooth" });
  }, []);

  // move on by itself when a film ends, unless someone is touching the row
  const ended = (i: number) => { if (!hold && seen && i === active) go((i + 1) % FILMS.length); };

  return (
    <section ref={box} className={`films${seen ? " seen" : ""}`} aria-label="Wild things to start from" onPointerDown={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <div className="films-h"><h2>Start from something wild</h2><span>{active + 1} / {FILMS.length}</span></div>
      <div className="films-track" ref={track}>
        {FILMS.map((f, i) => (
          <article key={f.id} className={`film${i === active ? " on" : ""}`} data-i={i} style={{ ["--tint" as string]: f.tint, ["--len" as string]: f.id === "ring" ? "4.7s" : "6s" }}>
            <video src={`/films/${f.id}.mp4`} poster={`/films/${f.id}.webp`} muted playsInline preload={i < 2 ? "auto" : "metadata"} onEnded={() => ended(i)} aria-hidden="true" />
            <div className="film-shade" />
            <div className="film-text">
              <h3 aria-label={f.name}>{f.name.split("").map((c, k) => <span key={k} style={{ ["--k" as string]: k }}>{c}</span>)}</h3>
              <p>{f.line}</p>
              <button className="film-cta" onClick={() => onPick(f)}>
                Make one like it
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 7h8M7.5 3.5 11 7l-3.5 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <span className="film-bar"><i /></span>
          </article>
        ))}
      </div>
      <div className="films-dots" role="tablist" aria-label="Films">
        {FILMS.map((f, i) => <button key={f.id} role="tab" aria-selected={i === active} aria-label={f.name} onClick={() => { setHold(true); go(i); }} />)}
      </div>
    </section>
  );
}
