"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// One sample every 50 ms of simulated time: [t ms, x, y, heading rad, vL, vR, light at robot, battery %, soil, boost, pump, edge LEDs, wake #]
type Row = number[];
type Result = { fell: boolean; why: string; wakes: number; minEdgeMm: number; driveS: number; pumpS: number; best: number; light: number; s: Row[]; error?: string };
type Cfg = { w: number; h: number; x: number; y: number; heading: number; sx: number; sy: number; sr: number; soil: number; batt: number; wakes: number; night: boolean; cable: boolean; seed: number };

const START: Cfg = { w: 1.0, h: 0.7, x: 0.28, y: 0.22, heading: 0, sx: 0.72, sy: 0.45, sr: 0.12, soil: 1200, batt: 100, wakes: 3, night: false, cable: false, seed: 1 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const mmss = (ms: number) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };

export function Playground() {
  const [cfg, setCfg] = useState<Cfg>(START);
  const [res, setRes] = useState<Result | null>(null);
  const [busy, setBusy] = useState(true);
  const [err, setErr] = useState("");
  const [k, setK] = useState(0);                 // index into samples
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(40);        // simulated seconds per real second
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<null | "sun" | "robot">(null);
  const reqId = useRef(0);

  // Run the real firmware whenever the setup changes (after a short pause, so dragging doesn't fire a run per pixel).
  useEffect(() => {
    const id = ++reqId.current; setBusy(true);
    const t = setTimeout(async () => {
      const q = new URLSearchParams({ w: String(cfg.w), h: String(cfg.h), x: String(cfg.x), y: String(cfg.y), heading: String(cfg.heading), sx: String(cfg.sx), sy: String(cfg.sy), sr: String(cfg.sr), soil: String(cfg.soil), batt: String(cfg.batt), wakes: String(cfg.wakes), night: cfg.night ? "1" : "0", cable: cfg.cable ? "1" : "0", seed: String(cfg.seed) });
      try {
        const r = await fetch(`/api/play?${q}`); const j = await r.json();
        if (id !== reqId.current) return;
        if (!r.ok || j.error) { setErr(j.error || "The simulator didn't answer."); setBusy(false); return; }
        setErr(""); setRes(j); setK(0); setPlaying(true); setBusy(false);
      } catch { if (id === reqId.current) { setErr("Couldn't reach the simulator. Check your connection."); setBusy(false); } }
    }, 450);
    return () => clearTimeout(t);
  }, [cfg]);

  // Playback: advance by simulated time, so the 15-minute sleeps between wake-ups pass quickly but the driving is watchable.
  const raf = useRef(0);
  useEffect(() => {
    if (!playing || !res) return;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last; last = now;
      setK((i) => {
        const rows = res.s; if (i >= rows.length - 1) { setPlaying(false); return i; }
        const gap = rows[i + 1][0] - rows[i][0];
        const sleeping = gap > 2000;                                  // deep sleep jumps the clock by 15 minutes
        const adv = sleeping ? 1 : Math.max(1, Math.round((dt / 1000) * speed * 1000 / 50));
        return Math.min(rows.length - 1, i + adv);
      });
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [playing, res, speed]);

  const row = res?.s[Math.min(k, (res?.s.length ?? 1) - 1)];
  const pad = 0.06, VW = cfg.w + pad * 2, VH = cfg.h + pad * 2;
  const X = (x: number) => x + pad, Y = (y: number) => cfg.h - y + pad;
  const trail = useMemo(() => {
    if (!res) return "";
    const pts: string[] = []; let moving = false;
    for (let i = 0; i <= Math.min(k, res.s.length - 1); i += 4) { const r = res.s[i]; if (Math.abs(r[4]) + Math.abs(r[5]) > 1e-3) moving = true; if (moving) pts.push(`${X(r[1]).toFixed(3)},${Y(r[2]).toFixed(3)}`); }
    return pts.join(" ");
  }, [res, k, cfg.h]); // eslint-disable-line react-hooks/exhaustive-deps

  const toDesk = useCallback((e: React.PointerEvent) => {
    const el = svg.current; if (!el) return null; const b = el.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * VW - pad, y: cfg.h - (((e.clientY - b.top) / b.height) * VH - pad) };
  }, [VW, VH, cfg.h]);
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current) return; const p = toDesk(e); if (!p) return;
    if (drag.current === "sun") setCfg((c) => ({ ...c, sx: clamp(p.x, 0, c.w), sy: clamp(p.y, 0, c.h) }));
    else setCfg((c) => ({ ...c, x: clamp(p.x, 0.1, c.w - 0.1), y: clamp(p.y, 0.1, c.h - 0.1) }));
  };
  const set = <K extends keyof Cfg>(key: K, v: Cfg[K]) => setCfg((c) => {
    const n = { ...c, [key]: v }; n.x = clamp(n.x, 0.1, n.w - 0.1); n.y = clamp(n.y, 0.1, n.h - 0.1); n.sx = clamp(n.sx, 0, n.w); n.sy = clamp(n.sy, 0, n.h); return n;
  });

  const rx = row ? row[1] : cfg.x, ry = row ? row[2] : cfg.y, th = row ? row[3] : (cfg.heading * Math.PI) / 180;
  const wake = row ? row[12] : 0, awake = row ? row[0] < 1e12 : true;
  const speedMs = row ? ((row[4] + row[5]) / 2) : 0;
  const driving = Math.abs(speedMs) > 0.002;
  const end = res && k >= res.s.length - 1;

  return (
    <main className="play">
      <style>{CSS}</style>
      <header className="play-head">
        <h1>Sunseeker, running for real</h1>
        <p>Move the sun, change the desk, drain the battery. Every move you see comes from the robot&apos;s actual firmware, compiled from source and run in a physics simulator. Nothing here is pre-recorded.</p>
      </header>

      <div className="play-grid">
        <section className="stage" aria-label="Desk, seen from above">
          <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" onPointerMove={onMove} onPointerUp={() => (drag.current = null)} onPointerLeave={() => (drag.current = null)} style={{ touchAction: "none" }}>
            <defs>
              <radialGradient id="sunG"><stop offset="0" stopColor="#ffd45c" stopOpacity={cfg.night ? 0 : 0.95} /><stop offset="0.55" stopColor="#ffd45c" stopOpacity={cfg.night ? 0 : 0.35} /><stop offset="1" stopColor="#ffd45c" stopOpacity="0" /></radialGradient>
            </defs>
            <rect x={X(0)} y={Y(cfg.h)} width={cfg.w} height={cfg.h} rx="0.012" className="desk" style={{ fill: cfg.night ? "#1b2330" : "#f1ece1" }} />
            {!cfg.night && (<g onPointerDown={(e) => { drag.current = "sun"; (e.target as Element).setPointerCapture?.(e.pointerId); }} style={{ cursor: "grab" }}>
              <circle cx={X(cfg.sx)} cy={Y(cfg.sy)} r={cfg.sr * 2.4} fill="url(#sunG)" />
              <circle cx={X(cfg.sx)} cy={Y(cfg.sy)} r="0.016" fill="#e8a317" stroke="#fff" strokeWidth="0.005" />
            </g>)}
            {trail && <polyline points={trail} className="trail" />}
            {/* robot: 14 cm track, 18 cm body, drawn to scale; heading 0 = facing up the desk */}
            <g transform={`translate(${X(rx)} ${Y(ry)}) rotate(${(-th * 180) / Math.PI})`} onPointerDown={(e) => { drag.current = "robot"; setPlaying(false); (e.target as Element).setPointerCapture?.(e.pointerId); }} style={{ cursor: "grab" }}>
              <circle r="0.09" className="body" />
              <rect x="-0.083" y="-0.022" width="0.012" height="0.044" rx="0.004" className="wheel" />
              <rect x="0.071" y="-0.022" width="0.012" height="0.044" rx="0.004" className="wheel" />
              <path d="M0 -0.072 L0.026 -0.034 L-0.026 -0.034 Z" className="nose" />
              {row && row[11] > 0 && <circle r="0.092" className="led" />}
            </g>
          </svg>
          <p className="hint">Drag the sun or the robot. The robot starts a run each time you let go.{busy && <b> Running the firmware…</b>}</p>
          {err && <p className="err" role="alert">{err}</p>}
        </section>

        <aside className="panel">
          <div className="readout" aria-live="polite">
            <Stat label="Light on the robot" v={row ? `${Math.round(row[6])}` : "–"} sub={res ? `best on this desk ${Math.round(res.best)}` : ""} />
            <Stat label="Battery" v={row ? `${row[7].toFixed(1)}%` : "–"} />
            <Stat label="Soil moisture" v={row ? `${Math.round(row[8])}` : "–"} sub={row && row[10] ? "pump running" : ""} />
            <Stat label="Speed" v={row ? `${Math.abs(speedMs * 100).toFixed(1)} cm/s` : "–"} sub={row ? (driving ? "driving" : "stopped") : ""} />
            <Stat label="Wake-up" v={res ? `${wake + 1} of ${res.wakes}` : "–"} sub={row ? `clock ${mmss(row[0])}` : ""} />
          </div>

          <div className="verdict" data-ok={res ? (!res.fell) : undefined}>
            {!res ? "Starting…" : res.fell ? `It fell off the desk. ${res.why}` : `Stayed on the desk. Closest a wheel came to the edge: ${res.minEdgeMm.toFixed(0)} mm. Driving time ${res.driveS.toFixed(0)} s, pump ${res.pumpS.toFixed(0)} s.`}
          </div>

          <div className="transport">
            <button onClick={() => { if (end) setK(0); setPlaying((p) => !p); }} disabled={!res}>{playing ? "Pause" : end ? "Replay" : "Play"}</button>
            <input aria-label="Position in the run" type="range" min={0} max={Math.max(0, (res?.s.length ?? 1) - 1)} value={k} onChange={(e) => { setPlaying(false); setK(Number(e.target.value)); }} />
            <label className="spd">Speed <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}><option value={10}>10×</option><option value={40}>40×</option><option value={150}>150×</option></select></label>
          </div>

          <fieldset>
            <legend>Try to break it</legend>
            <Slider label="Desk width" v={cfg.w} min={0.5} max={1.8} step={0.05} fmt={(v) => `${Math.round(v * 100)} cm`} on={(v) => set("w", v)} />
            <Slider label="Desk depth" v={cfg.h} min={0.4} max={1.0} step={0.05} fmt={(v) => `${Math.round(v * 100)} cm`} on={(v) => set("h", v)} />
            <Slider label="Sunlit patch size" v={cfg.sr} min={0.06} max={0.3} step={0.01} fmt={(v) => `${Math.round(v * 200)} cm wide`} on={(v) => set("sr", v)} />
            <Slider label="Battery" v={cfg.batt} min={0} max={100} step={1} fmt={(v) => `${v}%`} on={(v) => set("batt", v)} />
            <Slider label="Soil (dry ← → wet)" v={cfg.soil} min={200} max={2000} step={50} fmt={(v) => `${v}`} on={(v) => set("soil", v)} />
            <Slider label="Wake-ups to run" v={cfg.wakes} min={1} max={6} step={1} fmt={(v) => `${v}`} on={(v) => set("wakes", v)} />
            <Slider label="Robot heading" v={cfg.heading} min={0} max={359} step={15} fmt={(v) => `${v}°`} on={(v) => set("heading", v)} />
            <div className="toggles">
              <label><input type="checkbox" checked={cfg.night} onChange={(e) => set("night", e.target.checked)} /> Night</label>
              <label><input type="checkbox" checked={cfg.cable} onChange={(e) => set("cable", e.target.checked)} /> Charging cable plugged in</label>
              <button className="ghost" onClick={() => set("seed", cfg.seed + 1)}>Different sensor noise</button>
              <button className="ghost" onClick={() => setCfg(START)}>Reset</button>
            </div>
          </fieldset>
          <p className="fine">What you are seeing: the unchanged firmware for the ESP32 board, run against a model of the motors, light sensors, edge sensors, battery and soil probe. It&apos;s a simulation of the real hardware&apos;s measured behaviour, not the physical robot. Wake-ups happen every 15 minutes of simulated time, which is why the clock jumps between them.</p>
        </aside>
      </div>
    </main>
  );
}

function Stat({ label, v, sub }: { label: string; v: string; sub?: string }) {
  return <div className="stat"><span>{label}</span><strong>{v}</strong>{sub ? <em>{sub}</em> : null}</div>;
}
function Slider({ label, v, min, max, step, fmt, on }: { label: string; v: number; min: number; max: number; step: number; fmt: (v: number) => string; on: (v: number) => void }) {
  return <label className="sl"><span>{label}<b>{fmt(v)}</b></span><input type="range" min={min} max={max} step={step} value={v} onChange={(e) => on(Number(e.target.value))} /></label>;
}

const CSS = `
.play{max-width:1180px;margin:0 auto;padding:104px 18px 80px;color:#17181a}
.play-head h1{font-size:clamp(28px,5vw,44px);line-height:1.05;margin:0 0 10px;letter-spacing:-.02em}
.play-head p{max-width:62ch;margin:0 0 22px;color:#4a4d52;line-height:1.5}
.play-grid{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:22px;align-items:start}
@media(max-width:860px){.play-grid{grid-template-columns:1fr}}
.stage{background:#e9e4d8;border-radius:16px;padding:12px}
.stage svg{width:100%;height:auto;display:block;max-height:68vh}
.desk{stroke:#cfc7b4;stroke-width:.004}
.body{fill:#fff;stroke:#17181a;stroke-width:.006}
.wheel{fill:#17181a}.nose{fill:#e8a317}
.led{fill:none;stroke:#2f9e62;stroke-width:.005;stroke-dasharray:.01 .012}
.trail{fill:none;stroke:#3b5bdb;stroke-width:.006;stroke-linecap:round;stroke-linejoin:round;opacity:.85}
.hint{font-size:13px;color:#5c5f64;margin:8px 4px 0}.err{color:#b42318;font-size:14px;margin:6px 4px}
.panel{display:flex;flex-direction:column;gap:14px}
.readout{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.stat{background:#f6f4ee;border-radius:12px;padding:10px 12px;display:flex;flex-direction:column}
.stat span{font-size:12px;color:#5c5f64}.stat strong{font-size:22px;font-variant-numeric:tabular-nums}.stat em{font-size:12px;color:#5c5f64;font-style:normal}
.verdict{border-radius:12px;padding:12px 14px;background:#f6f4ee;font-size:14px;line-height:1.45}
.verdict[data-ok="true"]{background:#e6f4ea}.verdict[data-ok="false"]{background:#fdecea}
.transport{display:flex;align-items:center;gap:10px}.transport input{flex:1}
.transport button,.ghost{border:0;border-radius:999px;padding:10px 18px;background:#17181a;color:#fff;font-weight:600;cursor:pointer}
.transport button:disabled{opacity:.4}.ghost{background:#ece8dd;color:#17181a;padding:8px 14px;font-weight:500;font-size:13px}
.spd{font-size:12px;color:#5c5f64}.spd select{margin-left:4px}
fieldset{border:1px solid #e3dfd3;border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
legend{padding:0 6px;font-weight:600}
.sl{display:flex;flex-direction:column;gap:4px;font-size:13px}.sl span{display:flex;justify-content:space-between}.sl b{font-weight:600;font-variant-numeric:tabular-nums}
.toggles{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;font-size:14px}
.fine{font-size:12px;color:#6a6d72;line-height:1.5;margin:0}
`;
