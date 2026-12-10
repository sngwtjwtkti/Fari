"use client";
import { useEffect, useRef, useState } from "react";

// Real CAD, in the browser. Drag to turn, scroll to zoom. Loads three.js only when shown.
export function ModelViewer({ src, label, variant = "bench" }: { src: string; label: string; variant?: "bench" | "hero" | "stage" }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let disposed = false, raf = 0;
    let cleanup = () => {};
    (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const el = host.current; if (!el || disposed) return;
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(el.clientWidth, el.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      el.appendChild(renderer.domElement);
      const scene = new THREE.Scene();
      const cam = new THREE.PerspectiveCamera(30, el.clientWidth / el.clientHeight, 1, 5000);
      scene.add(new THREE.HemisphereLight(0xffffff, variant === "bench" ? 0xb8bfcc : 0x3a4aa8, 1.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(300, 500, 400); scene.add(key);
      const rim = new THREE.DirectionalLight(0xc9d0ff, 1.0); rim.position.set(-400, 200, -300); scene.add(rim);
      const controls = new OrbitControls(cam, renderer.domElement);
      controls.enableDamping = true; controls.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches; controls.autoRotateSpeed = variant === "hero" ? 1.1 : 0.6;
      if (variant === "hero") { controls.enableZoom = false; controls.enablePan = false; }
      controls.addEventListener("start", () => { controls.autoRotate = false; });
      try {
        const gltf = await new GLTFLoader().loadAsync(src);
        const obj = gltf.scene;
        obj.rotation.x = -Math.PI / 2;                        // CAD is Z-up
        obj.traverse((o) => { if (/leaves|stem/.test(o.name)) o.visible = false; });   // plant placeholders read as clutter in 3D
        obj.traverse((o) => {
          const m = o as import("three").Mesh;
          if (m.isMesh) {
            const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.02 });
            if (m.name.includes("tank")) { mat.transparent = true; mat.opacity = 0.45; mat.roughness = 0.1; }
            m.material = mat;
          }
        });
        scene.add(obj);
        const box = new THREE.Box3().setFromObject(obj), c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()).length();
        obj.position.sub(c);
        const f = variant === "hero" ? 1.18 : variant === "stage" ? 0.9 : 1.05;
        cam.position.set(s * f, s * f * 0.58, s * f * 1.05); cam.lookAt(0, 0, 0); controls.update();
        if (!disposed) setState("ready");
      } catch { if (!disposed) setState("error"); }
      const onResize = () => { cam.aspect = el.clientWidth / el.clientHeight; cam.updateProjectionMatrix(); renderer.setSize(el.clientWidth, el.clientHeight); };
      const ro = new ResizeObserver(onResize); ro.observe(el);
      const tick = () => { controls.update(); renderer.render(scene, cam); raf = requestAnimationFrame(tick); }; tick();
      cleanup = () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); };
    })();
    return () => { disposed = true; cleanup(); };
  }, [src, variant]);

  return (
    <div className={`viewer viewer-${variant}`} ref={host} role="img" aria-label={label}>
      {state === "loading" && <span className="viewer-note">Loading the 3D model…</span>}
      {state === "error" && <span className="viewer-note">The 3D model didn&apos;t load. The pictures show the same design.</span>}
    </div>
  );
}
