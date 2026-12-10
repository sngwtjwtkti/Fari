"use client";
import { useRef, useState } from "react";
import { SCENES, SCENE_LEN } from "./scenes";
import { ease, pop, seg, typed, useClock } from "./engine";
import "./clips.css";

const STICKERS = [["Designed", 2.4], ["Tested", 3.4], ["Ready to make", 4.4]] as const;

// The hero film: an idea is typed, the thing assembles, then it does its job. Five ideas, on a loop.
export function HeroClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 6);
  const [offset, setOffset] = useState(0);
  const run = Math.max(0, T - offset);
  const n = Math.floor(run / SCENE_LEN);
  const i = n % SCENES.length;
  const t = run - n * SCENE_LEN;
  const s = SCENES[i];
  const next = SCENES[(i + 1) % SCENES.length];
  const wipe = ease.inOut(seg(t, SCENE_LEN - .55, SCENE_LEN));
  const text = typed(s.prompt, t, .1, 44);
  const bubble = pop(t, 0, .35) * (1 - seg(t, 5.9, 6.3));
  const go = (k: number) => setOffset(T - k * SCENE_LEN);

  return (
    <figure className="hclip" ref={ref} aria-label={`Animation: ${s.prompt}`}>
      <div className="hclip-stage" style={{ background: s.bg }}>
        <s.C t={t} />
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
        <div className="hclip-wipe" style={{ background: next.bg, clipPath: `circle(${wipe * 75}% at 50% 55%)` }} />
      </div>
      <figcaption className="hclip-tabs">
        {SCENES.map((sc, k) => (
          <button key={sc.id} onClick={() => go(k)} aria-pressed={k === i} aria-label={`Play ${sc.name}`}>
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
  const T = useClock(ref, 6);
  const s = SCENES.find((x) => x.id === id) ?? SCENES[0];
  return <div ref={ref} className="scene-loop" style={{ background: s.bg }} aria-label={`Animation: ${s.prompt}`} role="img"><s.C t={T % SCENE_LEN} /></div>;
}
