"use client";
import { useEffect, useRef, useState } from "react";
import type { Sweep } from "./product";
import type { Stage } from "./stage";

const roundFloor = (st: Stage) => { st.floor.geometry.dispose(); st.floor.geometry = new st.THREE.CircleGeometry(80, 64); };

// The real model on a studio sweep: drag to turn it. Three.js loads only when this is on screen.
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
      const st = createStage(el, { envIntensity: 0.7 });
      roundFloor(st);
      (st.floor.material as import("three").ShadowMaterial).color.setHex(sweep.shadow);
      (st.floor.material as import("three").ShadowMaterial).opacity = 0.3;
      try {
        const p = await productFromGlb(src, sweep);
        if (disposed) { st.dispose(); return; }
        st.scene.add(p.root);
        const controls = new OrbitControls(st.camera, st.renderer.domElement);
        const fit = () => { st.resize(); controls.target.copy(frame(st.camera, p.height, p.width, 0.92)); controls.update(); };
        fit();
        controls.enableDamping = true; controls.enablePan = false;
        controls.minPolarAngle = 0.25; controls.maxPolarAngle = Math.PI / 2 - 0.04;
        controls.minDistance = st.camera.position.length() * 0.45; controls.maxDistance = st.camera.position.length() * 1.8;
        controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches; controls.autoRotateSpeed = 0.7;
        controls.addEventListener("start", () => { controls.autoRotate = false; });
        const ro = new ResizeObserver(fit); ro.observe(el);
        const tick = () => { controls.update(); st.render(); raf = requestAnimationFrame(tick); }; tick();
        setState("ready");
        cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); st.dispose(); };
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

// A still of the model for cards. One renders at a time, and each is kept for the visit.
let queue: Promise<unknown> = Promise.resolve();
export function ProductThumb({ src, sweep, cacheKey }: { src: string; sweep: Sweep; cacheKey: string }) {
  const [img, setImg] = useState<string | null>(null);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = `fari-thumb:${cacheKey}`;
    try { const hit = sessionStorage.getItem(k); if (hit) { setImg(hit); return; } } catch {}
    let gone = false;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      queue = queue.then(async () => {
        const el = host.current; if (gone || !el) return;
        const [{ createStage }, { productFromGlb, frame }] = await Promise.all([import("./stage"), import("./product")]);
        const box = document.createElement("div");
        box.style.cssText = "position:absolute;left:-9999px;top:0;width:640px;height:800px";
        document.body.appendChild(box);
        const st = createStage(box, { envIntensity: 0.7 });
        roundFloor(st);
        try {
          (st.floor.material as import("three").ShadowMaterial).color.setHex(sweep.shadow);
          (st.floor.material as import("three").ShadowMaterial).opacity = 0.3;
          st.renderer.setPixelRatio(1); st.resize();
          const p = await productFromGlb(src, sweep);
          st.scene.add(p.root); frame(st.camera, p.height, p.width, 0.72);
          st.render(); st.render();
          const url = st.renderer.domElement.toDataURL("image/webp", 0.86);
          try { sessionStorage.setItem(k, url); } catch {}
          if (!gone) setImg(url);
        } catch { /* leave the sweep empty */ }
        finally { st.dispose(); box.remove(); }
      });
    }, { rootMargin: "200px" });
    if (host.current) io.observe(host.current);
    return () => { gone = true; io.disconnect(); };
  }, [src, sweep, cacheKey]);
  // eslint-disable-next-line @next/next/no-img-element
  return <div ref={host} className="pthumb">{img ? <img src={img} alt="" /> : <i className="pstage-spin" />}</div>;
}
