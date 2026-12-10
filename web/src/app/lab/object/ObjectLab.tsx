"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// Internal: renders one object on a transparent background, framed 3/4, for the site's object images. ?kind=pets
export function ObjectLab() {
  const kind = useSearchParams().get("kind") || "pets";
  const host = useRef<HTMLDivElement>(null);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let dispose = () => {};
    document.documentElement.style.background = "transparent"; document.body.style.background = "transparent";
    (async () => {
      const THREE = await import("three");
      const { createStage } = await import("@/components/three/stage");
      const Mdl = await import("@/components/three/models");
      const el = host.current!; const s = createStage(el, { bloom: 0.3 });
      let obj: import("three").Object3D;
      switch (kind) {
        case "pets": obj = Mdl.feeder(); break;
        case "home": obj = Mdl.weatherPuck(); break;
        case "desk": { const g = Mdl.doorSign(); g.position.y = 6.25; obj = new THREE.Group().add(g); break; }
        case "kids": { const l = Mdl.lamp(); l.parts.bulbMat.emissiveIntensity = 2.2; l.parts.bulbMat.emissive.set(0xffb070); l.parts.light.intensity = 60; obj = l; break; }
        case "garden": obj = Mdl.sensorPot(); break;
        case "kitchen": obj = Mdl.coffeeScale(); break;
        case "outdoors": { const b = Mdl.bikeLight(); b.parts.ledMat.emissiveIntensity = 6; b.parts.lensMat.emissiveIntensity = 1.6; b.parts.glow.intensity = 30; b.rotation.z = 0.2; obj = b; break; }
        case "wearables": obj = Mdl.smartRing(); break;
        default: obj = await Mdl.sunseeker();
      }
      s.scene.add(obj);
      const box = new THREE.Box3().setFromObject(obj);
      obj.position.y -= box.min.y;
      const b2 = new THREE.Box3().setFromObject(obj), c = b2.getCenter(new THREE.Vector3()), r = b2.getSize(new THREE.Vector3()).length() / 2;
      const dist = r / Math.tan((s.camera.fov * Math.PI) / 360) * 1.3;
      const dir = new THREE.Vector3(0.62, 0.55, 1).normalize();
      s.camera.position.copy(c).addScaledVector(dir, dist); s.camera.lookAt(c);
      s.key.position.set(c.x + 40, c.y + 80, c.z + 50); s.key.target.position.copy(c); s.scene.add(s.key.target);
      s.key.intensity = 1.5; s.scene.environmentIntensity = 0.75; (s.floor.material as import("three").ShadowMaterial).opacity = 0.2;
      for (let i = 0; i < 3; i++) { s.render(); await new Promise((r) => setTimeout(r, 120)); }
      setDone(true);
      dispose = s.dispose;
    })();
    return () => dispose();
  }, [kind]);
  return <div id="obj" ref={host} data-done={done || undefined} style={{ position: "relative", width: 900, height: 900 }} />;
}
