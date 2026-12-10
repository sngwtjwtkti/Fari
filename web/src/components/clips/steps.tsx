"use client";
import { useRef } from "react";
import { clamp, ease, lerp, pop, seg, typed, useClock } from "./engine";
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

export function SeeClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 2);
  const t = T % 6;
  const apart = ease.inOut(seg(t, .3, 1.4)) * (1 - ease.inOut(seg(t, 3.6, 4.6)));
  const spin = Math.sin(T * .8) * 6;
  const checks = [pop(t, 1.6, 2.0), pop(t, 2.0, 2.4), pop(t, 2.4, 2.8)].map((v) => v * (1 - seg(t, 3.4, 3.7)));
  const glow = seg(t, 4.5, 5.0) * (1 - seg(t, 5.6, 6));
  const parts = [
    { y: -70, label: "Soft dome" },
    { y: 0, label: "Light ring" },
    { y: 70, label: "Battery base" },
  ];
  return (
    <div className="mini mini-see" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 300 260">
        <circle cx="150" cy="130" r={70 + glow * 50} fill="#3ddc97" opacity={glow * .35} />
        <g transform={`rotate(${spin} 150 130)`}>
          <g transform={`translate(0 ${lerp(0, parts[2].y, apart)})`}>
            <rect x="96" y="150" width="108" height="30" rx="15" fill="#3d4bff" />
            <rect x="110" y="158" width="18" height="14" rx="4" fill="#ffd23f" />
          </g>
          <g transform={`translate(0 ${lerp(0, parts[1].y, apart)})`}>
            <ellipse cx="150" cy="148" rx="50" ry="10" fill={glow > 0 ? "#3ddc97" : "#ff8fc7"} />
          </g>
          <g transform={`translate(0 ${lerp(0, parts[0].y, apart)})`}>
            <path d="M150 70c30 0 48 30 48 58 0 14-20 22-48 22s-48-8-48-22c0-28 18-58 48-58z" fill={glow > 0 ? "#c9f7e2" : "#ffffff"} />
            <ellipse cx="136" cy="100" rx="10" ry="16" fill="#fff" opacity=".8" />
          </g>
        </g>
        {parts.map((p, i) => (
          <g key={p.label} transform={`translate(214 ${130 + p.y * apart - 2}) scale(${checks[i]})`}>
            <rect x="0" y="-14" width="84" height="28" rx="14" fill="#fff" />
            <circle cx="14" cy="0" r="8" fill="#16b877" /><path d="m10 0 3 3 5-6" stroke="#fff" strokeWidth="2" fill="none" />
            <text x="28" y="4.5" fontSize="11" fontWeight="700" fill="#17132e" fontFamily="var(--font-body)">{["Fits", "Bright", "Safe"][i]}</text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export function GetClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 4);
  const t = T % 6.5;
  const go = ease.inOut(seg(t, .6, 3.0));
  const bx = lerp(58, 236, go), by = 168 - Math.sin(go * Math.PI) * 70;
  const door = ease.back(seg(t, 2.6, 3.1)) * (1 - seg(t, 5.6, 6.1));
  const party = seg(t, 3.1, 4.6);
  const show = 1 - seg(t, 5.8, 6.2);
  return (
    <div className="mini mini-get" ref={ref} aria-hidden="true">
      <svg viewBox="0 0 300 260">
        <path d="M58 168 Q147 40 236 168" fill="none" stroke="#17132e" strokeOpacity=".2" strokeWidth="3" strokeDasharray="6 8" />
        <g transform="translate(206 124)">
          <rect x="0" y="40" width="80" height="70" rx="6" fill="#fff" />
          <path d="M-8 44L40 4l48 40z" fill="#ff5c8a" />
          <rect x="28" y="70" width="24" height="40" rx="4" fill="#ffd23f" />
          <rect x="28" y="70" width={24 * (1 - door * .8)} height="40" rx="4" fill="#ff9f43" />
          <rect x="8" y="54" width="16" height="14" rx="3" fill="#7fcbff" />
        </g>
        <g transform={`translate(${bx} ${by}) rotate(${(go - .5) * 30 * (go < 1 ? 1 : 0)}) scale(${(go >= 1 ? 1 - seg(t, 3.0, 3.3) : pop(t, .2, .6)) * show})`}>
          <rect x="-24" y="-20" width="48" height="40" rx="7" fill="#ff9f43" />
          <rect x="-4" y="-20" width="8" height="40" fill="#ffd23f" />
          <path d="M0 -20c-10 -14 -22 -6 -10 0M0 -20c10 -14 22 -6 10 0" stroke="#ffd23f" strokeWidth="4" fill="none" />
        </g>
        {party > 0 && Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2, r = ease.out(party) * (50 + (i % 3) * 18);
          return <rect key={i} x={246 + Math.cos(a) * r} y={150 + Math.sin(a) * r - party * 20} width="7" height="11" rx="2" fill={["#3d4bff", "#ffd23f", "#ff8fc7", "#3ddc97"][i % 4]} transform={`rotate(${i * 40 + party * 300} ${246 + Math.cos(a) * r} ${150 + Math.sin(a) * r - party * 20})`} opacity={1 - party} />;
        })}
        <g transform="translate(14 140)">
          <rect x="0" y="16" width="70" height="56" rx="8" fill="#3d4bff" />
          <rect x="10" y="0" width="14" height="30" rx="3" fill="#2733d6" />
          <rect x="12" y="34" width="46" height="10" rx="5" fill="#fff" opacity=".6" />
          <rect x="12" y="50" width="30" height="10" rx="5" fill="#fff" opacity=".4" />
        </g>
      </svg>
    </div>
  );
}

// A robot pot wandering a desk, never closer to the edge than it should be, while the tries count up.
export function TriesClip() {
  const ref = useRef<HTMLDivElement>(null);
  const T = useClock(ref, 9);
  const tries = Math.min(1000, Math.floor(Math.pow(clamp(T / 7), 1.6) * 1000));
  const W = 260, H = 170, m = 22;
  const tri = (v: number, span: number) => { const k = ((v % (2 * span)) + 2 * span) % (2 * span); return k < span ? k : 2 * span - k; };
  const x = m + tri(T * 63, W - 2 * m), y = m + tri(T * 41 + 30, H - 2 * m);
  const sx = 70 + Math.sin(T * .5) * 60 + 60, sy = 60 + Math.cos(T * .4) * 30 + 25;
  return (
    <div className="mini mini-tries" ref={ref}>
      <svg viewBox="0 0 300 210" aria-hidden="true">
        <rect x="20" y="20" width={W} height={H} rx="18" fill="#ffb46b" />
        <rect x="30" y="30" width={W - 20} height={H - 20} rx="12" fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="6 7" opacity=".7" />
        <circle cx={20 + sx} cy={20 + sy} r="46" fill="#ffd23f" opacity=".75" />
        <g transform={`translate(${20 + x} ${20 + y})`}>
          <circle r="16" fill="#fff" />
          <circle r="9" fill="#ff8fc7" />
          <path d="M-4 -4c-6 -10 -2 -18 4 -20c4 6 2 14 -4 20z" fill="#3ddc97" />
        </g>
      </svg>
      <div className="tries-count">
        <span className="display num">{tries.toLocaleString("en-US")}</span><small>desks tried</small>
        <span className="display num tries-zero">0</span><small>falls</small>
      </div>
    </div>
  );
}
