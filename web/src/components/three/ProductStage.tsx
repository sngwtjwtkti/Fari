"use client";
import { useEffect, useRef, useState } from "react";
import type { Sweep } from "./sweep";
import type { Stage } from "./stage";

const roundFloor = (st: Stage) => { st.floor.geometry.dispose(); st.floor.geometry = new st.THREE.CircleGeometry(80, 64); };
const tint = (st: Stage, sweep: Sweep) => { const m = st.floor.material as import("three").ShadowMaterial; m.color.setHex(sweep.shadow); m.opacity = 0.3; };
const phone = () => matchMedia("(max-width: 900px), (pointer: coarse)").matches;

// The real model on a studio sweep: drag to turn it. Renders only when something moves, and never off screen.
export function ProductStage({ src, sweep, label }: { src: string; sweep: Sweep; label: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let disposed = false, raf = 0, cleanup = () => {};
    (async () => {
      const [{ createStage }, { productFromGlb, frame }, { OrbitControls }] = await Promise.all([
        import("./stage"), import("./product"), import("three/examples/jsm/controls/OrbitControls.js"),
      ]);
      const el = host.current; if (!el || disposed) return;
      const small = phone();
      const st = createStage(el, { envIntensity: 0.7, maxDpr: small ? 1.5 : 2, bloom: small ? 0 : 0.3, samples: small ? 2 : 4 });
      roundFloor(st); tint(st, sweep);
      try {
        const p = await productFromGlb(src, sweep);
        if (disposed) { st.dispose(); return; }
        st.scene.add(p.root);
        const controls = new OrbitControls(st.camera, st.renderer.domElement);
        controls.enableDamping = true; controls.enablePan = false;
        controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI / 2 - 0.04;
        const fit = () => { st.resize(); controls.target.copy(frame(st.camera, p.height, p.width, small ? 1.02 : 0.92)); controls.update(); wake(); };
        let visible = true, last = 0;
        const until = performance.now() + 9000;
        const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
        controls.autoRotate = !reduce; controls.autoRotateSpeed = 0.8;
        const loop = (t: number) => {
          raf = 0;
          if (!visible) return;
          if (t > until) controls.autoRotate = false;
          const moved = controls.update();
          st.render();
          if (!raf && (moved || controls.autoRotate || t - last < 700)) raf = requestAnimationFrame(loop);
        };
        const wake = () => { last = performance.now(); if (!raf && visible) raf = requestAnimationFrame(loop); };
        controls.addEventListener("start", () => { controls.autoRotate = false; wake(); });
        controls.addEventListener("change", wake);
        fit();
        const limit = st.camera.position.distanceTo(controls.target);
        controls.minDistance = limit * 0.45; controls.maxDistance = limit * 1.8;
        const ro = new ResizeObserver(fit); ro.observe(el);
        const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }); io.observe(el);
        const vis = () => { visible = document.visibilityState === "visible"; if (visible) wake(); };
        document.addEventListener("visibilitychange", vis);
        setState("ready");
        cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); controls.dispose(); st.dispose(); };
      } catch { st.dispose(); if (!disposed) setState("error"); }
    })();
    return () => { disposed = true; cleanup(); };
  }, [src, sweep]);

  return (
    <div className="pstage" ref={host} role="img" aria-label={label} data-state={state}>
      {state === "loading" && <span className="pstage-note"><i className="pstage-spin" />Setting up the studio…</span>}
      {state === "error" && <span className="pstage-note">The 3D model didn&apos;t load. Refresh to try again.</span>}
    </div>
  );
}

// A still of the model for cards. One renders at a time, and each is kept on this device.
const mem = new Map<string, string>();
let queue: Promise<unknown> = Promise.resolve();
const read = (k: string) => { if (mem.has(k)) return mem.get(k)!; try { return localStorage.getItem(k); } catch { return null; } };
const keep = (k: string, v: string) => {
  mem.set(k, v);
  try { localStorage.setItem(k, v); } catch {
    try { Object.keys(localStorage).filter((x) => x.startsWith("fari-thumb:")).slice(0, 10).forEach((x) => localStorage.removeItem(x)); localStorage.setItem(k, v); } catch {}
  }
};

export function ProductThumb({ src, sweep, cacheKey }: { src: string; sweep: Sweep; cacheKey: string }) {
  const k = `fari-thumb:v2:${cacheKey}`;
  const [img, setImg] = useState<string | null>(() => mem.get(k) ?? null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const hit = read(k); if (hit) { setImg(hit); return; }
    let gone = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      queue = queue.then(async () => {
        if (gone) return;
        const [{ createStage }, { productFromGlb, frame }] = await Promise.all([import("./stage"), import("./product")]);
        const box = document.createElement("div");
        box.style.cssText = "position:fixed;left:-9999px;top:0;width:480px;height:600px;pointer-events:none";
        document.body.appendChild(box);
        const st = createStage(box, { envIntensity: 0.7, maxDpr: 1, bloom: 0, samples: 4 });
        try {
          roundFloor(st); tint(st, sweep);
          const p = await productFromGlb(src, sweep);
          st.scene.add(p.root); frame(st.camera, p.height, p.width, 0.72);
          st.render();
          const url = st.renderer.domElement.toDataURL("image/webp", 0.82);
          keep(k, url);
          if (!gone) setImg(url);
        } catch { /* leave the sweep empty */ }
        finally { st.dispose(); box.remove(); }
      });
    }, { rootMargin: "300px" });
    if (host.current) io.observe(host.current);
    return () => { gone = true; io.disconnect(); };
  }, [src, sweep, k]);
  // eslint-disable-next-line @next/next/no-img-element
  return <div ref={host} className="pthumb">{img ? <img src={img} alt="" decoding="async" /> : <i className="pstage-spin" />}</div>;
}
