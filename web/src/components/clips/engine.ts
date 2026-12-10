"use client";
import { useEffect, useState, type RefObject } from "react";

// Tiny animation toolkit for Fari's coded clips: a clock that runs only while the clip is on screen, and easing helpers.
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const ease = {
  out: (x: number) => 1 - Math.pow(1 - x, 3),
  in: (x: number) => x * x * x,
  inOut: (x: number) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  back: (x: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  spring: (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.cos(x * Math.PI * 3.2) * Math.exp(-x * 5.5)),
};
// A value that drops in from `from` with a spring, starting at `a` and settling by `b`.
export const drop = (t: number, a: number, b: number, from: number) => lerp(from, 0, ease.spring(seg(t, a, b)));
export const pop = (t: number, a: number, b: number) => ease.back(seg(t, a, b));

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mix(a: string, b: string, x: number) {
  const [r1, g1, b1] = hex(a), [r2, g2, b2] = hex(b), k = clamp(x);
  return `rgb(${Math.round(lerp(r1, r2, k))},${Math.round(lerp(g1, g2, k))},${Math.round(lerp(b1, b2, k))})`;
}
export const typed = (text: string, t: number, start: number, cps = 38) => text.slice(0, Math.max(0, Math.floor((t - start) * cps)));

// Seconds since the clip first came into view. Pauses off screen; holds a still frame when motion is reduced.
export function useClock(ref: RefObject<Element | null>, still = 0) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setT(still); return; }
    let raf = 0, last = 0, acc = 0, on = false;
    const tick = (now: number) => { acc += Math.min(.05, (now - last) / 1000); last = now; setT(acc); raf = requestAnimationFrame(tick); };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; last = performance.now(); raf = requestAnimationFrame(tick); }
      else if (!e.isIntersecting && on) { on = false; cancelAnimationFrame(raf); }
    }, { threshold: .1 });
    if (ref.current) io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [ref, still]);
  return t;
}
