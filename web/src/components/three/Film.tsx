"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { Stage } from "./stage";
import type { Scene3D } from "./scenes3d";

export type FilmApi = { draw: (id: string, t: number) => void };

// A live 3D canvas that can show any of the hero scenes. The parent drives time; this paints frames and labels.
export const Film = forwardRef<FilmApi, { ids: readonly string[]; className?: string; onBg?: (bg: string) => void }>(function Film({ ids, className, onBg }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const labelsEl = useRef<HTMLDivElement>(null);
  const st = useRef<{ stage?: Stage; scenes: Record<string, Scene3D>; ready: boolean; pending?: [string, number] }>({ scenes: {}, ready: false });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const paint = (id: string, t: number) => {
    const { stage, scenes } = st.current;
    const sc = scenes[id];
    if (!stage || !sc) { st.current.pending = [id, t]; return; }
    Object.entries(scenes).forEach(([k, v]) => { v.root.visible = k === id; });
    sc.update(t);
    stage.render();
    onBg?.(sc.bg(t));
    const box = labelsEl.current; if (!box) return;
    const ls = sc.labels?.(t) ?? [];
    const w = box.clientWidth, h = box.clientHeight;
    while (box.children.length < ls.length) box.appendChild(document.createElement("span"));
    Array.from(box.children).forEach((el, i) => {
      const e = el as HTMLSpanElement, l = ls[i];
      if (!l || l.show <= 0.01) { e.style.opacity = "0"; return; }
      const v = l.at.clone().project(stage.camera);
      e.textContent = l.text; e.className = `film-label film-${l.tone}`;
      e.style.opacity = String(Math.min(1, l.show));
      const half = (e.offsetWidth || 160) / 2 + 10;
      const x = Math.min(w - half, Math.max(half, ((v.x + 1) / 2) * w)), y = Math.min(h - 60, Math.max(70, ((1 - v.y) / 2) * h));
      e.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%) scale(${0.7 + 0.3 * Math.min(1, l.show)})`;
    });
  };

  useImperativeHandle(ref, () => ({ draw: paint }));

  useEffect(() => {
    let dead = false, ro: ResizeObserver | undefined;
    (async () => {
      try {
        const [{ createStage }, { buildScene }] = await Promise.all([import("./stage"), import("./scenes3d")]);
        const el = host.current; if (!el || dead) return;
        const stage = createStage(el);
        st.current.stage = stage;
        for (const id of ids) {
          const sc = await buildScene(id, stage);
          if (dead) return;
          sc.root.visible = false; stage.scene.add(sc.root); st.current.scenes[id] = sc;
        }
        ro = new ResizeObserver(() => stage.resize()); ro.observe(el);
        st.current.ready = true; setReady(true);
        const p = st.current.pending; if (p) paint(p[0], p[1]);
      } catch (e) { console.warn("3D stage unavailable", e); if (!dead) setFailed(true); }
    })();
    return () => { dead = true; ro?.disconnect(); st.current.stage?.dispose(); st.current = { scenes: {}, ready: false }; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`film ${className ?? ""}`} ref={host} data-ready={ready || undefined}>
      <div className="film-labels" ref={labelsEl} aria-hidden="true" />
      {!ready && !failed && <span className="film-loading" aria-hidden="true" />}
    </div>
  );
});
