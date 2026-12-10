"use client";
import { useEffect, useRef, useState } from "react";
import { Film, type FilmApi } from "../three/Film";
import { ease, pop, seg, typed, useClock } from "./engine";
import "./clips.css";

export const SCENE_LEN = 7.2;
export const SCENES = [
  { id: "lamp", name: "Sunrise lamp", prompt: "A bedside lamp that wakes my kid with a sunrise at 7" },
  { id: "feeder", name: "Cat feeder", prompt: "A cat feeder that only opens for the cat whose turn it is" },
  { id: "bike", name: "Bike light", prompt: "A bike light that gets brighter when I brake" },
  { id: "pot", name: "Sun-seeking pot", prompt: "A plant pot that drives itself into the sun and waters the plant" },
  { id: "sign", name: "Door sign", prompt: "A door sign that shows when I'm in a meeting" },
];
const IDS = SCENES.map((s) => s.id);
const STICKERS = [["Designed", 2.4], ["Tested", 3.4], ["Ready to make", 4.4]] as const;

// The hero film: an idea is typed, the thing assembles in real 3D, then it does its job. Five ideas, on a loop.
export function HeroClip() {
  const ref = useRef<HTMLDivElement>(null);
  const film = useRef<FilmApi>(null);
  const stage = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 6);
  const [offset, setOffset] = useState(0);
  const run = Math.max(0, T - offset);
  const n = Math.floor(run / SCENE_LEN);
  const i = n % SCENES.length;
  const t = run - n * SCENE_LEN;
  const s = SCENES[i];
  const wipe = ease.inOut(seg(t, SCENE_LEN - .45, SCENE_LEN));
  const text = typed(s.prompt, t, .1, 44);
  const bubble = pop(t, 0, .35) * (1 - seg(t, 5.9, 6.3));

  useEffect(() => { film.current?.draw(s.id, t); }, [s.id, t]);

  return (
    <figure className="hclip" ref={ref} aria-label={`Animation: ${s.prompt}`}>
      <div className="hclip-stage" ref={stage}>
        <Film ref={film} ids={IDS} onBg={(bg) => { if (stage.current) stage.current.style.background = bg; }} />
        <div className="hclip-bubble" style={{ transform: `scale(${bubble})`, opacity: bubble }}>
          <span className="hclip-you">You</span>
          <span>{text}<i className="hclip-caret" style={{ opacity: text.length < s.prompt.length || Math.floor(t * 2) % 2 ? 1 : 0 }} /></span>
        </div>
        <ul className="hclip-stickers">
          {STICKERS.map(([label, at], k) => {
            const p = pop(t, at, at + .4) * (1 - seg(t, 6.2, 6.6));
            return (
              <li key={label} style={{ transform: `translateY(${(1 - p) * 20}px) scale(${.6 + .4 * p}) rotate(${(k - 1) * 3}deg)`, opacity: p }}>
                <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="9" cy="9" r="9" fill="#16b877" /><path d="m5 9.2 2.6 2.6L13 6.4" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" /></svg>{label}
              </li>
            );
          })}
        </ul>
        <div className="hclip-wipe" style={{ opacity: wipe, backdropFilter: `blur(${wipe * 18}px)`, WebkitBackdropFilter: `blur(${wipe * 18}px)` }} />
      </div>
      <figcaption className="hclip-tabs">
        {SCENES.map((sc, k) => (
          <button key={sc.id} onClick={() => setOffset(T - k * SCENE_LEN)} aria-pressed={k === i} aria-label={`Play ${sc.name}`}>
            <span className="hclip-tab-name">{sc.name}</span>
            <span className="hclip-bar"><i style={{ transform: `scaleX(${k === i ? t / SCENE_LEN : k < i ? 1 : 0})` }} /></span>
          </button>
        ))}
      </figcaption>
    </figure>
  );
}

// One scene on its own loop, for spots like the Explore feature card.
export function SceneLoop({ id }: { id: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const film = useRef<FilmApi>(null);
  const T = useClock(ref, 6);
  const t = T % SCENE_LEN;
  useEffect(() => { film.current?.draw(id, t); }, [id, t]);
  const sc = SCENES.find((x) => x.id === id) ?? SCENES[0];
  return <div ref={ref} className="scene-loop" role="img" aria-label={`Animation: ${sc.prompt}`}><Film ref={film} ids={[id]} onBg={(bg) => { if (ref.current) ref.current.style.background = bg; }} /></div>;
}
