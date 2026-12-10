"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Run } from "@/lib/runs";

// One real run from Sunseeker's digital twin: the actual firmware driving a physics model of the robot on a random desk.
// The desk is drawn to scale; the yellow glow is where the sun lands; the line is the path the robot really took.
export function DeskRun({ run, duration = 4200, delay = 0, showScale = false, loop = false }: {
  run: Run; duration?: number; delay?: number; showScale?: boolean; loop?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const [k, setK] = useState(0);              // how far along the path, 0..1
  const gid = useId().replace(/:/g, "");
  const pad = 0.05, W = run.w + pad * 2, H = run.h + pad * 2;
  const X = (x: number) => x + pad, Y = (y: number) => run.h - y + pad;
  const pts = run.path.map(([x, y]) => `${X(x).toFixed(3)},${Y(y).toFixed(3)}`);
  const n = Math.max(1, Math.round(k * (pts.length - 1)));
  const [cx, cy] = run.path[n] ?? run.path[0];

  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setK(1); return; }
    let raf = 0, t0 = 0, started = false, timer: ReturnType<typeof setTimeout>;
    const step = (t: number) => {
      if (!t0) t0 = t;
      const p = Math.min(1, (t - t0) / duration);
      setK(1 - Math.pow(1 - p, 2.2));
      if (p < 1) raf = requestAnimationFrame(step);
      else if (loop) timer = setTimeout(() => { t0 = 0; setK(0); raf = requestAnimationFrame(step); }, 2600);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) { started = true; timer = setTimeout(() => (raf = requestAnimationFrame(step)), delay); }
    }, { threshold: 0.35 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); clearTimeout(timer); };
  }, [duration, delay, loop]);

  const [sx, sy, sr] = run.sun;
  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" className="deskrun" role="img"
      aria-label={`Simulated desk ${Math.round(run.w * 100)} by ${Math.round(run.h * 100)} cm: the robot found the sun and stayed on the desk`}>
      <defs>
        <radialGradient id={`sun${gid}`}>
          <stop offset="0" stopColor="#ffd34a" stopOpacity=".95" />
          <stop offset=".55" stopColor="#ffd34a" stopOpacity=".35" />
          <stop offset="1" stopColor="#ffd34a" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`desk${gid}`}><rect x={pad} y={pad} width={run.w} height={run.h} rx=".02" /></clipPath>
      </defs>
      <rect x={pad} y={pad} width={run.w} height={run.h} rx=".02" className="deskrun-top" />
      <g clipPath={`url(#desk${gid})`}>
        <circle cx={X(sx)} cy={Y(sy)} r={sr * 2.2} fill={`url(#sun${gid})`} />
      </g>
      <rect x={pad} y={pad} width={run.w} height={run.h} rx=".02" className="deskrun-edge" />
      <polyline points={pts.slice(0, n + 1).join(" ")} className="deskrun-path" />
      <circle cx={X(run.path[0][0])} cy={Y(run.path[0][1])} r=".012" className="deskrun-start" />
      <circle cx={X(cx)} cy={Y(cy)} r=".09" className="deskrun-bot" />
      <circle cx={X(cx)} cy={Y(cy)} r=".022" className="deskrun-core" />
      {showScale && (
        <g className="deskrun-scale">
          <line x1={pad} x2={pad + run.w} y1={H - .012} y2={H - .012} />
          <line x1={pad} x2={pad} y1={H - .03} y2={H} /><line x1={pad + run.w} x2={pad + run.w} y1={H - .03} y2={H} />
        </g>
      )}
    </svg>
  );
}
