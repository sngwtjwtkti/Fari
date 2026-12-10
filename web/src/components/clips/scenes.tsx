"use client";
import { clamp, drop, ease, lerp, mix, pop, seg } from "./engine";

// Five short scenes, each an idea turning into a real thing and doing its job.
// Every scene runs on its own clock `t` (0 → SCENE_LEN seconds): build (0–2s), come alive (2–6.2s), hold.
export const SCENE_LEN = 7.2;

type P = { t: number };

/* ── 1. Sunrise lamp ─────────────────────────────────────────── */
function Lamp({ t }: P) {
  const k = ease.inOut(seg(t, 3.1, 5.4)); // night → morning
  const table = drop(t, .15, 1.1, 160);
  const base = drop(t, .7, 1.6, -260);
  const dome = drop(t, 1.0, 2.0, -320);
  const on = seg(t, 2.9, 3.4);
  const flip = t > 3.0;
  return (
    <svg viewBox="0 0 400 400" className="scene">
      <defs>
        <radialGradient id="lg-glow"><stop offset="0" stopColor={mix("#ff7a4d", "#ffe27a", k)} stopOpacity=".95" /><stop offset="1" stopColor={mix("#ff7a4d", "#ffd23f", k)} stopOpacity="0" /></radialGradient>
        <radialGradient id="lg-dome" cx=".45" cy=".35"><stop offset="0" stopColor={on ? mix("#ffb48a", "#fffbe6", k) : "#ffffff"} /><stop offset="1" stopColor={on ? mix("#ff6a3d", "#ffc94d", k) : "#d9d2ff"} /></radialGradient>
        <clipPath id="lg-win"><rect x="236" y="54" width="124" height="132" rx="24" /></clipPath>
      </defs>
      <rect width="400" height="400" fill={mix("#2d2266", "#ffd6ae", k)} />
      {[[60, 70], [110, 40], [180, 86], [40, 150], [200, 30], [150, 130]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i % 2 ? 2.2 : 3} fill="#fff" opacity={(1 - k) * (.45 + .45 * Math.sin(t * 2.4 + i * 1.7))} />
      ))}
      <g clipPath="url(#lg-win)">
        <rect x="236" y="54" width="124" height="132" fill={mix("#3a2d85", "#ffe8c4", k)} />
        <circle cx="330" cy={lerp(100, 74, k)} r="15" fill="#fff6d6" opacity={1 - k} />
        <circle cx="300" cy={lerp(215, 118, k)} r="26" fill="#ffb347" />
        <circle cx="300" cy={lerp(215, 118, k)} r={38 + 4 * Math.sin(t * 3)} fill="#ffd23f" opacity={.35 * k} />
      </g>
      <rect x="236" y="54" width="124" height="132" rx="24" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="6" />
      <path d="M298 54v132M236 120h124" stroke="#fff" strokeOpacity=".5" strokeWidth="4" />
      {[0, 1, 2].map((i) => {
        const z = (t * .7 + i * .33) % 1;
        return <text key={i} x={190 + z * 30 + i * 8} y={200 - z * 70} fontSize={14 + i * 4} fontWeight="800" fill="#fff" opacity={(1 - k) * Math.sin(z * Math.PI) * clamp(t - 1.6)} fontFamily="var(--font-display)">z</text>;
      })}
      <circle cx="160" cy="246" r={lerp(30, 175, on * (.55 + .45 * k))} fill="url(#lg-glow)" opacity={on} />
      <g transform={`translate(0 ${table})`}>
        <rect x="56" y="300" width="230" height="26" rx="13" fill={mix("#5b4bd1", "#ff9f6b", k)} />
        <rect x="82" y="326" width="16" height="80" rx="6" fill={mix("#4a3cb8", "#f08a55", k)} />
        <rect x="244" y="326" width="16" height="80" rx="6" fill={mix("#4a3cb8", "#f08a55", k)} />
        <g transform={`translate(232 270) scale(${flip ? 1 + .18 * Math.sin(seg(t, 3, 3.35) * Math.PI) : 1})`}>
          <rect x="-30" y="-16" width="60" height="32" rx="10" fill="#17132e" />
          <text x="0" y="7" textAnchor="middle" fontSize="18" fontWeight="800" fill={flip ? "#ffd23f" : "#ff8fc7"} fontFamily="var(--font-display)">{flip ? "7:00" : "6:59"}</text>
        </g>
      </g>
      <ellipse cx="160" cy={298 + base} rx="48" ry="11" fill="#fff" />
      <rect x="116" y={286 + base} width="88" height="14" rx="7" fill="#efeaff" />
      <g transform={`translate(0 ${dome})`}>
        <path d="M160 196c32 0 52 28 52 58 0 22-14 34-52 34s-52-12-52-34c0-30 20-58 52-58z" fill="url(#lg-dome)" />
        <ellipse cx="146" cy="226" rx="12" ry="18" fill="#fff" opacity=".55" />
      </g>
    </svg>
  );
}

/* ── 2. Cat feeder ───────────────────────────────────────────── */
function Cat({ x, flip, color, stripe, tag, t, blink }: { x: number; flip?: boolean; color: string; stripe: string; tag?: number; t: number; blink: number }) {
  const wag = Math.sin(t * 5) * 14;
  const shut = blink < .14;
  return (
    <g transform={`translate(${x} 292) scale(${flip ? -1 : 1} 1)`}>
      <path d={`M-44 6c-22 -6 -34 -26 -26 -46`} transform={`rotate(${wag} -44 6)`} fill="none" stroke={color} strokeWidth="12" strokeLinecap="round" />
      <ellipse cx="-6" cy="0" rx="50" ry="34" fill={color} />
      <path d="M-30 -24c6 10 6 30 0 50M-12 -30c6 12 6 36 0 58" stroke={stripe} strokeWidth="6" strokeLinecap="round" fill="none" opacity=".55" />
      <ellipse cx="-30" cy="30" rx="10" ry="7" fill={color} />
      <ellipse cx="22" cy="30" rx="10" ry="7" fill={color} />
      <g transform="translate(46 -30)">
        <path d="M-22 -14l-4 -30 22 16zM10 -18l14 -26 4 32z" fill={color} />
        <path d="M-19 -18l-2 -16 11 9zM12 -21l9 -14 2 17z" fill="#ffc1dc" />
        <circle r="30" fill={color} />
        {shut ? <><path d="M-16 -4h10M8 -4h10" stroke="#17132e" strokeWidth="3.5" strokeLinecap="round" /></>
          : <><ellipse cx="-11" cy="-4" rx="4.5" ry="6" fill="#17132e" /><ellipse cx="13" cy="-4" rx="4.5" ry="6" fill="#17132e" /><circle cx="-9.5" cy="-6" r="1.6" fill="#fff" /><circle cx="14.5" cy="-6" r="1.6" fill="#fff" /></>}
        <path d="M-1 6l4 4 4-4z" fill="#ff6f9f" />
        <path d="M3 10c-2 5-8 6-10 3M3 10c2 5 8 6 10 3" stroke="#17132e" strokeWidth="2" fill="none" strokeLinecap="round" />
        <path d="M-24 6h-14M-24 12l-12 4M28 6h14M28 12l12 4" stroke="#17132e" strokeOpacity=".35" strokeWidth="1.6" />
        {tag !== undefined && <>
          <path d="M-20 22c12 8 30 8 42 0" stroke="#3d4bff" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle cx="1" cy="31" r="6" fill="#ffd23f" />
          <circle cx="1" cy="31" r={6 + 14 * tag} fill="none" stroke="#ffd23f" strokeWidth="3" opacity={1 - tag} />
        </>}
      </g>
    </g>
  );
}

function Feeder({ t }: P) {
  const body = drop(t, .15, 1.1, -300);
  const lids = pop(t, .9, 1.4);
  const eye = pop(t, 1.3, 1.8);
  const a = lerp(-140, 92, ease.out(seg(t, 2.0, 3.0)));
  const b = lerp(560, 312, ease.out(seg(t, 4.3, 5.2)));
  const scan = seg(t, 3.0, 3.4);
  const open = ease.back(seg(t, 3.35, 3.8)) * (1 - ease.inOut(seg(t, 6.5, 7.0)));
  const deny = seg(t, 5.2, 6.0);
  const shake = deny > 0 && deny < 1 ? Math.sin(deny * Math.PI * 8) * 7 * (1 - deny) : 0;
  const scanB = seg(t, 5.0, 5.4);
  const eyeCol = t > 5.05 && t < 5.9 ? "#ff5c8a" : t > 3.0 && t < 4.2 ? "#3ddc97" : "#17132e";
  return (
    <svg viewBox="0 0 400 400" className="scene">
      <rect width="400" height="400" fill="#d6f6e6" />
      <circle cx="200" cy="140" r="120" fill="#c3f0da" />
      <rect y="322" width="400" height="78" fill="#bdeed4" />
      <ellipse cx="200" cy="326" rx="120" ry="12" fill="#17132e" opacity=".08" />
      <Cat x={a} color="#ff9f43" stripe="#e0782a" tag={scan} t={t} blink={(t * .6) % 3} />
      <Cat x={b} flip color="#9a93b8" stripe="#7a7398" t={t + 1} blink={((t + 1.3) * .6) % 3} />
      <g transform={`translate(0 ${body})`}>
        <rect x="120" y="244" width="160" height="80" rx="34" fill="#fff" />
        <rect x="120" y="296" width="160" height="10" fill="#3ddc97" />
        <ellipse cx="160" cy="246" rx="30" ry="10" fill="#2b2160" />
        <ellipse cx="240" cy="246" rx="30" ry="10" fill="#2b2160" />
        {[0, 1, 2, 3, 4].map((i) => {
          const f = seg(t, 3.65 + i * .07, 4.3 + i * .07);
          return <circle key={i} cx={148 + i * 6} cy={244 - Math.sin(f * Math.PI) * (26 + i * 5)} r="4.5" fill="#c9773c" opacity={f > 0 ? 1 : 0} />;
        })}
        <g transform={`scale(${lids}) `} style={{ transformOrigin: "200px 240px" }}>
          <rect x="128" y="232" width="64" height="11" rx="5.5" fill="#3ddc97" transform={`rotate(${-82 * open} 130 238)`} />
          <rect x="208" y="232" width="64" height="11" rx="5.5" fill="#3ddc97" transform={`rotate(${shake} 240 238)`} />
        </g>
        <g transform={`translate(200 272) scale(${eye})`}>
          <circle r="12" fill="#17132e" />
          <circle r="5.5" fill={eyeCol} />
          <circle cx="-3" cy="-3" r="2" fill="#fff" />
          {scan > 0 && scan < 1 && <path d={`M0 0L${-60} -30L${-60} 30z`} fill="#3ddc97" opacity={.25 * Math.sin(scan * Math.PI)} />}
          {scanB > 0 && scanB < 1 && <path d="M0 0L60 -30L60 30z" fill="#ff5c8a" opacity={.25 * Math.sin(scanB * Math.PI)} />}
        </g>
      </g>
      <g transform={`translate(300 196) scale(${pop(t, 5.4, 5.8) * (1 - seg(t, 6.6, 7))})`}>
        <rect x="-62" y="-20" width="124" height="38" rx="19" fill="#17132e" />
        <text x="0" y="5" textAnchor="middle" fontSize="15" fontWeight="700" fill="#fff" fontFamily="var(--font-body)">Not your turn</text>
      </g>
      <g transform={`translate(92 196) scale(${pop(t, 3.5, 3.9) * (1 - seg(t, 4.6, 5))})`}>
        <rect x="-58" y="-20" width="116" height="38" rx="19" fill="#3ddc97" />
        <text x="0" y="5" textAnchor="middle" fontSize="15" fontWeight="700" fill="#17132e" fontFamily="var(--font-body)">Mochi&apos;s turn</text>
      </g>
    </svg>
  );
}

/* ── 3. Bike light ───────────────────────────────────────────── */
function dist(t: number) { // ride, then brake hard at 3.6s
  if (t < 3.6) return 300 * t;
  const d = Math.min(t - 3.6, 1.0);
  return 300 * 3.6 + 300 * d - 150 * d * d;
}
function Bike({ t }: P) {
  const wheel = pop(t, .15, .9);
  const frame = ease.out(seg(t, .6, 1.5));
  const light = pop(t, 1.3, 1.9);
  const brake = seg(t, 3.6, 3.75);
  const fade = 1 - seg(t, 5.8, 6.8) * .7;
  const bright = brake > 0 ? brake * fade : t > 2 ? .35 + .3 * (Math.sin(t * 9) > 0 ? 1 : 0) : 0;
  const d = dist(t);
  const ang = (d / (2 * Math.PI * 70)) * 360;
  return (
    <svg viewBox="0 0 400 400" className="scene">
      <defs>
        <radialGradient id="bk-glow"><stop offset="0" stopColor="#ff4d6d" stopOpacity=".95" /><stop offset=".45" stopColor="#ff4d6d" stopOpacity=".35" /><stop offset="1" stopColor="#ff4d6d" stopOpacity="0" /></radialGradient>
        <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b3fb8" /><stop offset="1" stopColor="#ff8fc7" /></linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#bk-sky)" />
      <circle cx="320" cy="250" r="54" fill="#ffd23f" opacity=".9" />
      {[0, 1, 2, 3].map((i) => {
        const x = (((i * 140 - d * .25) % 560) + 560) % 560 - 100;
        return <path key={i} d={`M${x} 330 q30 -40 70 -26 q24 -30 60 -6 q30 -6 40 32z`} fill="#3a2a85" opacity=".55" />;
      })}
      <rect y="330" width="400" height="70" fill="#2b2160" />
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const x = (((i * 90 - d) % 540) + 540) % 540 - 70;
        return <rect key={i} x={x} y="362" width="46" height="7" rx="3.5" fill="#ffd23f" opacity=".8" />;
      })}
      {t < 3.7 && t > 2 && [0, 1, 2].map((i) => <rect key={i} x={20 + ((t * 700 + i * 60) % 120)} y={220 + i * 30} width="40" height="4" rx="2" fill="#fff" opacity=".35" />)}
      <g transform={`translate(200 280) scale(${wheel})`}>
        <circle r="70" fill="none" stroke="#17132e" strokeWidth="12" />
        <circle r="62" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="2" />
        <g transform={`rotate(${ang})`}>{[0, 30, 60, 90, 120, 150].map((a) => <line key={a} x1="-62" x2="62" transform={`rotate(${a})`} stroke="#fff" strokeOpacity=".6" strokeWidth="2" />)}</g>
        <circle r="10" fill="#ffd23f" />
      </g>
      <path d="M200 280L262 170M262 170L300 280M262 170l-8 -40" fill="none" stroke="#3d4bff" strokeWidth="13" strokeLinecap="round" strokeDasharray="420" strokeDashoffset={420 * (1 - frame)} />
      <path d="M226 124h58c8 0 8 12 0 14h-48c-12 0-16-14-10-14z" fill="#17132e" opacity={frame} />
      <circle cx="268" cy="196" r={lerp(30, 160, bright)} fill="url(#bk-glow)" opacity={bright} />
      {brake > 0 && [0, 1, 2].map((i) => {
        const r = seg(t, 3.65 + i * .25, 4.6 + i * .25);
        return <circle key={i} cx="268" cy="196" r={20 + r * 120} fill="none" stroke="#ff4d6d" strokeWidth="4" opacity={(1 - r) * (r > 0 ? .8 : 0)} />;
      })}
      <g transform={`translate(268 196) rotate(-28) scale(${light})`}>
        <rect x="-17" y="-34" width="34" height="68" rx="17" fill="#fff" />
        <rect x="-11" y="-26" width="22" height="52" rx="11" fill={mix("#7a1f33", "#ff4d6d", clamp(bright * 1.4))} />
        <rect x="-6" y="-20" width="5" height="22" rx="2.5" fill="#fff" opacity={.3 + bright * .6} />
      </g>
      <g transform={`translate(110 96) scale(${pop(t, 3.7, 4.1) * (1 - seg(t, 6.4, 6.9))}) rotate(-6)`}>
        <rect x="-70" y="-22" width="140" height="44" rx="22" fill="#fff" />
        <text x="0" y="7" textAnchor="middle" fontSize="20" fontWeight="800" fill="#ff4d6d" fontFamily="var(--font-display)">Braking!</text>
      </g>
    </svg>
  );
}

/* ── 4. Plant pot that seeks the sun ─────────────────────────── */
function Pot({ t }: P) {
  const desk = drop(t, .15, 1.0, 180);
  const base = drop(t, .7, 1.5, -300);
  const grow = ease.back(seg(t, 1.2, 2.0));
  const move = ease.inOut(seg(t, 2.1, 4.2));
  const x = lerp(120, 278, move);
  const roll = (x - 120) / 14 * 57;
  const sun = seg(t, 3.9, 4.6);
  const perk = lerp(24, -2, ease.back(sun)) + Math.sin(t * 2.2) * 3 * sun;
  const water = seg(t, 4.7, 5.6);
  const wet = seg(t, 5.2, 5.8);
  return (
    <svg viewBox="0 0 400 400" className="scene">
      <defs><linearGradient id="pt-beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".85" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      <rect width="400" height="400" fill="#fff1c2" />
      <rect x="250" y="20" width="130" height="110" rx="22" fill="#bfe6ff" />
      <circle cx="340" cy="56" r="20" fill="#ffd23f" />
      <path d="M250 75h130M315 20v110" stroke="#fff" strokeWidth="6" />
      <polygon points="260,130 380,130 360,318 230,318" fill="url(#pt-beam)" opacity=".7" />
      <g transform={`translate(0 ${desk})`}>
        <ellipse cx="295" cy="320" rx="72" ry="12" fill="#ffd23f" opacity=".9" />
        <rect x="24" y="324" width="352" height="24" rx="12" fill="#ff9f43" />
        <rect x="40" y="348" width="320" height="60" fill="#f08a2d" />
      </g>
      <g transform={`translate(${x} ${base})`}>
        <ellipse cx="0" cy="322" rx="50" ry="6" fill="#17132e" opacity=".12" />
        {[-28, 28].map((wx) => (
          <g key={wx} transform={`translate(${wx} 310) rotate(${roll})`}><circle r="12" fill="#17132e" /><path d="M-8 0h16M0 -8v16" stroke="#fff" strokeWidth="2.5" /></g>
        ))}
        <rect x="-46" y="268" width="92" height="40" rx="18" fill="#fff" />
        <rect x="-46" y="276" width="92" height="9" fill="#3ddc97" />
        <circle cx="-30" cy="296" r="3" fill="#3d4bff" /><circle cx="30" cy="296" r="3" fill="#3d4bff" />
        <path d="M-36 208h72l-8 62h-56z" fill="#ff8fc7" />
        <rect x="-40" y="202" width="80" height="12" rx="6" fill="#ff6fb3" />
        <ellipse cx="0" cy="208" rx="34" ry="6" fill={mix("#a0704a", "#5a3a22", wet)} />
        <g transform={`translate(0 206) scale(${grow})`}>
          {[[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]].map(([s, row], i) => (
            <path key={i} d="M0 0C-10 -20 -8 -44 0 -64C8 -44 10 -20 0 0z"
              fill={i % 2 ? "#3ddc97" : "#22b97c"}
              transform={`rotate(${s * (22 + row * 18) + (s || 1) * perk * (row === 2 ? .3 : 1)}) scale(${1 - row * .15})`} />
          ))}
        </g>
        {[0, 1, 2].map((i) => {
          const f = seg(t, 4.7 + i * .18, 5.25 + i * .18);
          return <path key={i} d="M0 -7c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" transform={`translate(${-10 + i * 10} ${120 + f * 84})`} fill="#7fcbff" opacity={f > 0 && f < 1 ? 1 : 0} />;
        })}
        {water > 0 && <g transform={`translate(0 120) scale(${pop(t, 4.5, 4.8) * (1 - seg(t, 5.8, 6.1))})`}><path d="M-22 0h44l-6 -16h-32z" fill="#7fcbff" /><rect x="-24" y="-22" width="48" height="8" rx="4" fill="#3d4bff" /></g>}
        {[0, 1, 2, 3].map((i) => {
          const s = seg(t, 5.7 + i * .08, 6.3 + i * .08);
          const a = i * 1.6;
          return <path key={i} d="M0 -6L1.6 -1.6 6 0 1.6 1.6 0 6 -1.6 1.6 -6 0 -1.6 -1.6z" transform={`translate(${Math.cos(a) * 50} ${170 + Math.sin(a) * 30}) scale(${Math.sin(s * Math.PI) * 1.8})`} fill="#ffd23f" />;
        })}
      </g>
    </svg>
  );
}

/* ── 5. Meeting door sign ────────────────────────────────────── */
function Sign({ t }: P) {
  const door = drop(t, .15, 1.0, 420);
  const sign = pop(t, .9, 1.5);
  const card = ease.back(seg(t, 2.3, 2.9));
  const fly = ease.inOut(seg(t, 3.3, 3.8));
  const f = seg(t, 3.75, 4.25);
  const sx = Math.abs(Math.cos(f * Math.PI));
  const busy = f >= .5;
  const moon = pop(t, 4.4, 4.9);
  return (
    <svg viewBox="0 0 400 400" className="scene">
      <rect width="400" height="400" fill="#ece6ff" />
      <rect y="356" width="400" height="44" fill="#d8ceff" />
      <g transform={`translate(0 ${door})`}>
        <rect x="96" y="30" width="196" height="330" rx="16" fill="#b9a7ff" />
        <rect x="116" y="200" width="156" height="130" rx="12" fill="#c9bbff" />
        <circle cx="262" cy="214" r="11" fill="#ffd23f" />
        <rect x="256" y="210" width="26" height="8" rx="4" fill="#ffd23f" />
      </g>
      <g transform={`translate(194 112) scale(${sign * sx} ${sign})`}>
        <rect x="-64" y="-46" width="128" height="92" rx="20" fill="#fff" />
        <circle cx="0" cy="-8" r="22" fill={busy ? "#ff5c8a" : "#3ddc97"} />
        {busy ? <rect x="-11" y="-11" width="22" height="6" rx="3" fill="#fff" /> : <path d="M-9 -8l6 6 12 -12" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
        <text x="0" y="34" textAnchor="middle" fontSize="18" fontWeight="800" fill="#17132e" fontFamily="var(--font-display)">{busy ? "In a meeting" : "Come in"}</text>
      </g>
      <g transform={`translate(${lerp(lerp(540, 300, card), 194, fly)} ${lerp(268, 112, fly)}) scale(${lerp(1, .15, fly)})`} opacity={1 - seg(t, 3.7, 3.85)}>
        <rect x="-86" y="-38" width="172" height="76" rx="18" fill="#fff" />
        <rect x="-86" y="-38" width="10" height="76" rx="5" fill="#ff5c8a" />
        <text x="-64" y="-6" fontSize="17" fontWeight="800" fill="#17132e" fontFamily="var(--font-display)">Team meeting</text>
        <text x="-64" y="20" fontSize="15" fontWeight="600" fill="#827d9c" fontFamily="var(--font-body)">Now, until 10:30</text>
      </g>
      <g transform={`translate(296 60) scale(${moon * (1 - seg(t, 6.5, 7))})`}>
        <circle r="26" fill="#17132e" />
        <path d="M6 -12a13 13 0 1 0 6 20a10 10 0 1 1 -6 -20z" fill="#ffd23f" />
      </g>
      {busy && [0, 1, 2].map((i) => {
        const s = seg(t, 4.3 + i * .3, 5.6 + i * .3);
        return <path key={i} d={`M${60 - s * 30} ${200 + i * 26} q-10 10 0 20`} stroke="#ff5c8a" strokeWidth="4" fill="none" strokeLinecap="round" opacity={Math.sin(s * Math.PI) * .7} />;
      })}
    </svg>
  );
}

export const SCENES = [
  { id: "lamp", name: "Sunrise lamp", bg: "#2d2266", ink: "#ffffff", prompt: "A bedside lamp that wakes my kid with a sunrise at 7", C: Lamp },
  { id: "feeder", name: "Cat feeder", bg: "#d6f6e6", ink: "#17132e", prompt: "A cat feeder that only opens for the cat whose turn it is", C: Feeder },
  { id: "bike", name: "Bike light", bg: "#5b3fb8", ink: "#ffffff", prompt: "A bike light that gets brighter when I brake", C: Bike },
  { id: "pot", name: "Sun-seeking pot", bg: "#fff1c2", ink: "#17132e", prompt: "A plant pot that drives itself into the sun and waters the plant", C: Pot },
  { id: "sign", name: "Door sign", bg: "#ece6ff", ink: "#17132e", prompt: "A door sign that shows when I'm in a meeting", C: Sign },
];
