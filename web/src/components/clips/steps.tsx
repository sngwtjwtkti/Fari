"use client";
import { useEffect, useRef } from "react";
import { Film, type FilmApi } from "../three/Film";
import { clamp, pop, seg, typed, useClock } from "./engine";
import "./clips.css";

// Small looping clips for "how it works": say it, see it, get it, and the thousand tries.

export function SayClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 5.5);
  const t = T % 7;
  const ask = "A night light that turns green when it's okay to get up";
  const out = 1 - seg(t, 6.4, 6.9);
  const dots = seg(t, 2.6, 3.6);
  const reply = pop(t, 3.6, 4.0);
  const chips = [pop(t, 4.4, 4.8), pop(t, 4.7, 5.1), pop(t, 5.0, 5.4)];
  return (
    <div className="mini mini-say" ref={ref} aria-hidden="true">
      <div className="chat" style={{ opacity: out }}>
        <div className="msg msg-you" style={{ transform: `scale(${pop(t, 0, .3)})` }}>{typed(ask, t, .2, 26)}<i className="hclip-caret" style={{ opacity: t < 2.4 ? 1 : 0 }} /></div>
        {dots > 0 && dots < 1 && <div className="msg msg-fari typing"><i /><i /><i /></div>}
        <div className="msg msg-fari" style={{ transform: `scale(${reply})`, opacity: reply }}>Love it. A soft lamp, green at the time you pick, dim enough to sleep by. Shall I design it?</div>
        <div className="chat-chips">{["Bedside", "Battery or plug?", "About $40"].map((c, i) => <span key={c} style={{ transform: `scale(${chips[i]})`, opacity: chips[i] }}>{c}</span>)}</div>
      </div>
    </div>
  );
}

function MiniFilm({ id, still, className, children }: { id: string; still: number; className: string; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const film = useRef<FilmApi>(null);
  const T = useClock(ref, still);
  useEffect(() => { film.current?.draw(id, T); }, [id, T]);
  return <div className={`mini ${className}`} ref={ref}><Film ref={film} ids={[id]} onBg={(bg) => { if (ref.current) ref.current.style.background = bg; }} />{children}</div>;
}

export function SeeClip() { return <MiniFilm id="explode" still={2.6} className="mini-see" />; }
export function GetClip() { return <MiniFilm id="parcel" still={4} className="mini-get" />; }

export function TriesClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 9);
  const tries = Math.min(1000, Math.floor(Math.pow(clamp(T / 7), 1.6) * 1000));
  return (
    <div className="mini mini-tries" ref={ref}>
      <div className="tries-film"><MiniFilm id="tries" still={3} className="mini-desk" /></div>
      <div className="tries-count">
        <span className="display num">{tries.toLocaleString("en-US")}</span><small>desks tried</small>
        <span className="display num tries-zero">0</span><small>falls</small>
      </div>
    </div>
  );
}
