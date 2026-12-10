// Every object on the Fari site, modelled in code. Units are centimetres; y is up.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/* ── Materials ─────────────────────────────────────────────── */
export const M = {
  plastic: (c: string | number, r = 0.32) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
  soft: (c: string | number, r = 0.72) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color(0xffffff) }),
  metal: (c: string | number, r = 0.2) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: r }),
  paint: (c: string | number) => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),
  rubber: (c: string | number = 0x1c1b22) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.88 }),
  frost: (c: string | number, r = 0.5) => new THREE.MeshPhysicalMaterial({ color: c, transmission: 1, roughness: r, thickness: 2.4, ior: 1.46, attenuationColor: new THREE.Color(c), attenuationDistance: 6 }),
  glass: (c: string | number = 0xffffff, r = 0.04) => new THREE.MeshPhysicalMaterial({ color: c, transmission: 1, roughness: r, thickness: 0.6, ior: 1.5, specularIntensity: 1 }),
  glow: (c: string | number, i = 2) => new THREE.MeshStandardMaterial({ color: 0x000000, emissive: c, emissiveIntensity: i, roughness: 0.4 }),
  ceramic: (c: string | number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.35 }),
};

const shadow = <T extends THREE.Object3D>(o: T) => { o.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
const rbox = (w: number, h: number, d: number, r: number, seg = 6) => new RoundedBoxGeometry(w, h, d, seg, r);
const lathe = (pts: [number, number][], seg = 96) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => new THREE.Mesh(g, m);

/* ── Textures drawn in code ────────────────────────────────── */
export function canvasTex(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const ctx = cv.getContext("2d")!; draw(ctx);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
export function woodTexture(base = "#c48b5a", dark = "#9c6438") {
  return canvasTex(1024, 512, (c) => {
    c.fillStyle = base; c.fillRect(0, 0, 1024, 512);
    let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 140; i++) {
      const y = rnd() * 512, a = 0.05 + rnd() * 0.12;
      c.strokeStyle = `rgba(90,50,20,${a})`; c.lineWidth = 1 + rnd() * 3;
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= 1024; x += 32) c.lineTo(x, y + Math.sin(x / 140 + i) * 6 + Math.sin(x / 37 + i * 3) * 1.5);
      c.stroke();
    }
    const g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "rgba(255,255,255,.06)"); g.addColorStop(1, dark + "22");
    c.fillStyle = g; c.fillRect(0, 0, 1024, 512);
  });
}

/* ── Plant (shared by pots) ────────────────────────────────── */
function leafGeometry(len: number, wid: number) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(wid, len * 0.25, wid * 0.9, len * 0.7, 0, len);
  s.bezierCurveTo(-wid * 0.9, len * 0.7, -wid, len * 0.25, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, curveSegments: 24 });
  // curl the leaf backwards along its length so it reads as soft, not flat
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setZ(i, p.getZ(i) + Math.pow(y / len, 2) * len * 0.28); }
  g.computeVertexNormals();
  return g;
}
export function plant(scale = 1) {
  const g = new THREE.Group();
  const greens = [0x2fae6a, 0x3cc97c, 0x27985c, 0x45d488];
  const leaves: THREE.Object3D[] = [];
  for (let i = 0; i < 9; i++) {
    const len = (7 + (i % 3) * 2.2) * scale, wid = (1.5 + (i % 2) * 0.4) * scale;
    const m = new THREE.MeshPhysicalMaterial({ color: greens[i % 4], roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color(0xc9ffd9), side: THREE.DoubleSide, clearcoat: 0.3 });
    const leaf = mesh(leafGeometry(len, wid), m);
    const pivot = new THREE.Group(); pivot.add(leaf);
    pivot.rotation.y = (i / 9) * Math.PI * 2 + i * 0.4;
    leaf.rotation.x = -0.25 - (i % 3) * 0.16;
    pivot.userData.base = leaf.rotation.x;
    g.add(pivot); leaves.push(pivot);
  }
  g.userData.leaves = leaves;
  return shadow(g);
}

/* ── Sunrise lamp ──────────────────────────────────────────── */
export function lamp() {
  const g = new THREE.Group();
  const base = mesh(lathe([[0, 0], [5.6, 0], [6.1, 0.25], [6.3, 0.9], [6.1, 1.7], [5.4, 2.3], [0, 2.3]]), M.ceramic(0xf3eee8));
  const ring = mesh(new THREE.TorusGeometry(5.35, 0.16, 16, 96), M.metal(0xe7c48a, 0.25)); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2;
  const domeGeo = lathe(Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * Math.PI; return [Math.max(0.001, Math.sin(a) * 5.2), 2.1 + (1 - Math.cos(a)) * 6.2] as [number, number]; }));
  const dome = mesh(domeGeo, M.frost(0xfff4e6, 0.42));
  const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfbf6ee, emissive: 0xff8a4c, emissiveIntensity: 0, roughness: 0.5 });
  const bulb = mesh(new THREE.SphereGeometry(2.1, 48, 32), bulbMat); bulb.position.y = 7;
  const light = new THREE.PointLight(0xff9a5c, 0, 90, 1.6); light.position.y = 7.5; light.castShadow = false;
  g.add(base, ring, dome, bulb, light);
  shadow(g); bulb.castShadow = false; dome.castShadow = true;
  return Object.assign(g, { parts: { base, dome, bulb, bulbMat, light, ring } });
}

export function clockDisplay() {
  const g = new THREE.Group();
  const body = mesh(rbox(8.4, 4.2, 3, 1), M.plastic(0x1d1936, 0.25));
  let text = "";
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.6, roughness: 0.2 });
  const screen = mesh(new THREE.PlaneGeometry(7, 3), screenMat); screen.position.z = 1.51;
  const set = (t: string, color: string) => {
    if (t + color === text) return; text = t + color;
    const c = cv.getContext("2d")!; c.fillStyle = "#000"; c.fillRect(0, 0, 512, 256);
    c.fillStyle = color; c.font = "800 190px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, 256, 140);
    tex.needsUpdate = true;
  };
  set("6:59", "#ff8fc7");
  g.add(body, screen); shadow(g);
  return Object.assign(g, { set });
}

export function tableTop(w = 70, d = 34) {
  const wood = woodTexture();
  wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
  const top = mesh(rbox(w, 2.6, d, 0.9), new THREE.MeshPhysicalMaterial({ map: wood, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.4 }));
  top.position.y = -1.3;
  return shadow(top);
}

/* ── Cat feeder ────────────────────────────────────────────── */
export function feeder() {
  const g = new THREE.Group();
  const body = mesh(rbox(24, 8.5, 13, 3.6), M.plastic(0xf3efe8, 0.34)); body.position.y = 4.25;
  const band = mesh(rbox(24.1, 1.2, 13.1, 0.6), M.plastic(0x3ddc97, 0.35)); band.position.y = 2.4;
  const bowlGeo = lathe([[0, -2.3], [2.8, -2.2], [3.8, -1.4], [4.2, -0.2], [4.55, 0.15], [4.7, 0.05]], 96);
  const steel = M.metal(0xdfe3ea, 0.16); steel.side = THREE.DoubleSide;
  const bowls = [-5.6, 5.6].map((x) => { const b = mesh(bowlGeo, steel); b.position.set(x, 8.5, 0); return b; });
  const lidMat = M.plastic(0x4fd9a0, 0.28);
  const lids = [-5.6, 5.6].map((x) => {
    const pivot = new THREE.Group(); pivot.position.set(x, 8.75, -5.2);
    const lid = mesh(rbox(10.4, 0.7, 10.4, 0.32), lidMat); lid.position.set(0, 0, 5.2);
    const nub = mesh(rbox(2.4, 0.5, 0.9, 0.2), M.plastic(0x2fb57d)); nub.position.set(0, 0.45, 9.6);
    pivot.add(lid, nub); return pivot;
  });
  const cam = new THREE.Group(); cam.position.set(0, 5.2, 6.52);
  const camBody = mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.5, 64), M.plastic(0x16131f, 0.18)); camBody.rotation.x = Math.PI / 2;
  const lens = mesh(new THREE.SphereGeometry(0.75, 48, 32, 0, Math.PI * 2, 0, Math.PI / 2), M.glass(0x2a2f4a, 0.02)); lens.rotation.x = Math.PI / 2; lens.position.z = 0.25;
  const ledMat = M.glow(0x3ddc97, 0);
  const led = mesh(new THREE.TorusGeometry(1.15, 0.09, 12, 64), ledMat); led.position.z = 0.27;
  cam.add(camBody, lens, led);
  g.add(body, band, ...bowls, ...lids, cam);
  shadow(g);
  const kibble = new THREE.Group();
  const kMat = new THREE.MeshPhysicalMaterial({ color: 0xa8622f, roughness: 0.65, clearcoat: 0.2 });
  for (let i = 0; i < 16; i++) { const k = mesh(new THREE.DodecahedronGeometry(0.55, 1), kMat); k.castShadow = true; k.visible = false; kibble.add(k); }
  g.add(kibble);
  return Object.assign(g, { parts: { lids, ledMat, kibble } });
}

export function tag(color: number) {
  const g = new THREE.Group();
  const disc = mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.28, 64), M.metal(color, 0.18)); disc.rotation.x = Math.PI / 2;
  const loop = mesh(new THREE.TorusGeometry(0.45, 0.1, 12, 32), M.metal(color, 0.25)); loop.position.y = 2.05;
  const paw = mesh(new THREE.CircleGeometry(0.55, 32), M.metal(0x7a5a20, 0.5)); paw.position.set(0, -0.2, 0.15);
  g.add(disc, loop, paw);
  return shadow(g);
}

/* ── Bike light and wheel ──────────────────────────────────── */
export function bikeLight() {
  const g = new THREE.Group();
  const body = mesh(new THREE.CapsuleGeometry(1.7, 5.4, 12, 48), M.soft(0xf4f2f7, 0.6));
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0xff2443, roughness: 0.18, transmission: 0.35, thickness: 1, emissive: 0xff1f3d, emissiveIntensity: 0.2, clearcoat: 1 });
  const lens = mesh(new THREE.CapsuleGeometry(1.32, 4.7, 12, 48), lensMat); lens.scale.set(1, 1, 0.55); lens.position.z = 0.95;
  const ledMat = M.glow(0xff3352, 0.5);
  const leds = new THREE.Group();
  for (let i = 0; i < 4; i++) { const l = mesh(new THREE.SphereGeometry(0.42, 24, 16), ledMat); l.position.set(0, -2.1 + i * 1.4, 0.95); leds.add(l); }
  const strap = mesh(new THREE.TorusGeometry(2.05, 0.38, 16, 64), M.rubber(0x26232e)); strap.rotation.y = Math.PI / 2; strap.position.z = -1.2;
  const glow = new THREE.PointLight(0xff2443, 0, 80, 1.8); glow.position.z = 3;
  g.add(body, lens, leds, strap, glow);
  shadow(g);
  return Object.assign(g, { parts: { lensMat, ledMat, glow } });
}

export function wheel(R = 30) {
  const g = new THREE.Group();
  const tire = mesh(new THREE.TorusGeometry(R, 1.9, 32, 160), M.rubber(0x1d1c22));
  const rim = mesh(new THREE.TorusGeometry(R - 1.9, 0.75, 16, 160), M.metal(0xd7dbe3, 0.22));
  const hub = mesh(new THREE.CylinderGeometry(1.6, 1.6, 6, 48), M.metal(0xc0c5cf, 0.3)); hub.rotation.x = Math.PI / 2;
  const spokeMat = M.metal(0xe9ecf2, 0.25);
  const spokes = new THREE.Group();
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2, side = i % 2 ? 1 : -1;
    const from = new THREE.Vector3(Math.cos(a) * 1.4, Math.sin(a) * 1.4, side * 2.6), to = new THREE.Vector3(Math.cos(a + 0.2) * (R - 2.4), Math.sin(a + 0.2) * (R - 2.4), 0);
    const len = from.distanceTo(to);
    const s = mesh(new THREE.CylinderGeometry(0.08, 0.08, len, 8), spokeMat);
    s.position.copy(from).add(to).multiplyScalar(0.5); s.lookAt(to); s.rotateX(Math.PI / 2);
    spokes.add(s);
  }
  g.add(tire, rim, hub, spokes);
  return shadow(g);
}

/* ── E-paper door sign ─────────────────────────────────────── */
export function doorSign() {
  const g = new THREE.Group();
  const frame = mesh(rbox(18, 12.5, 1.4, 1.1), M.plastic(0xfbfafd, 0.36));
  const cv = document.createElement("canvas"); cv.width = 900; cv.height = 600;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const screen = mesh(new THREE.PlaneGeometry(15.4, 10.27), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); screen.position.z = 0.71;
  let last = "";
  const draw = (state: "free" | "busy" | "dark" | "light") => {
    if (state === last) return; last = state;
    const c = cv.getContext("2d")!;
    const paper = "#ece9df";
    c.fillStyle = state === "dark" ? "#1c1b20" : paper; c.fillRect(0, 0, 900, 600);
    if (state === "dark" || state === "light") { tex.needsUpdate = true; return; }
    const busy = state === "busy";
    c.fillStyle = busy ? "#d8344e" : "#2f9f68"; c.beginPath(); c.arc(450, 230, 110, 0, Math.PI * 2); c.fill();
    c.strokeStyle = paper; c.lineWidth = 34; c.lineCap = "round"; c.beginPath();
    if (busy) { c.moveTo(395, 230); c.lineTo(505, 230); } else { c.moveTo(395, 232); c.lineTo(435, 272); c.lineTo(510, 190); }
    c.stroke();
    c.fillStyle = "#222"; c.font = "800 92px system-ui, sans-serif"; c.textAlign = "center"; c.fillText(busy ? "In a meeting" : "Come in", 450, 470);
    c.font = "600 44px system-ui, sans-serif"; c.fillStyle = "#555"; c.fillText(busy ? "Back at 10:30" : "Free until 10:00", 450, 545);
    tex.needsUpdate = true;
  };
  draw("free");
  g.add(frame, screen); shadow(g);
  return Object.assign(g, { draw });
}

export function door() {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({ color: 0xa99be6, roughness: 0.55, clearcoat: 0.25 });
  const slab = mesh(rbox(64, 130, 4.4, 0.8), paint);
  const inset = (y: number, h: number) => {
    const p = mesh(rbox(48, h, 1.2, 1.2), new THREE.MeshPhysicalMaterial({ color: 0xb8acee, roughness: 0.5, clearcoat: 0.3 }));
    p.position.set(0, y, 2.2); return p;
  };
  const handle = new THREE.Group();
  const rose = mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.8, 64), M.metal(0xd9b46a, 0.22)); rose.rotation.x = Math.PI / 2;
  const lever = mesh(new THREE.CapsuleGeometry(0.9, 11, 8, 32), M.metal(0xd9b46a, 0.18)); lever.rotation.z = Math.PI / 2; lever.position.set(-5, 0, 2.2);
  const neck = mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.4, 32), M.metal(0xd9b46a, 0.2)); neck.rotation.x = Math.PI / 2; neck.position.z = 1.2;
  handle.add(rose, lever, neck); handle.position.set(23, -10, 2.4);
  g.add(slab, inset(-36, 44), inset(26, 56), handle);
  return shadow(g);
}

/* ── Coffee scale ──────────────────────────────────────────── */
export function coffeeScale() {
  const g = new THREE.Group();
  const slab = mesh(rbox(17, 2.4, 17, 1.6), M.soft(0xf2f0f6, 0.55)); slab.position.y = 1.2;
  const pad = mesh(rbox(14, 0.4, 14, 0.2), M.rubber(0x2a2733)); pad.position.y = 2.5;
  const disp = mesh(rbox(7, 1.2, 0.6, 0.25), M.plastic(0x15131c, 0.15)); disp.position.set(0, 1.4, 8.6);
  const digits = canvasTex(512, 128, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 512, 128); c.fillStyle = "#ffd23f"; c.font = "800 96px system-ui"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("250.0 g", 256, 70); });
  const scr = mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: digits, emissiveIntensity: 1.5 })); scr.position.set(0, 1.4, 8.92); scr.scale.y = 0.6;
  const mug = mesh(lathe([[0, 0], [3.6, 0], [3.9, 0.3], [4.1, 1.2], [4.3, 7.4], [4.45, 7.8], [4.1, 7.9], [3.85, 7.6], [3.7, 1.4], [0, 1.4]]), M.ceramic(0x3d4bff)); mug.position.y = 2.7;
  const handle = mesh(new THREE.TorusGeometry(2.1, 0.55, 20, 64, Math.PI * 1.2), M.ceramic(0x3d4bff)); handle.position.set(4.2, 6.9, 0); handle.rotation.z = -Math.PI * 0.6;
  const coffee = mesh(new THREE.CircleGeometry(3.8, 64), new THREE.MeshPhysicalMaterial({ color: 0x5a2d12, roughness: 0.1, clearcoat: 1 })); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 9.6;
  const crema = mesh(new THREE.RingGeometry(2.6, 3.8, 64), new THREE.MeshPhysicalMaterial({ color: 0xb07a4a, roughness: 0.4 })); crema.rotation.x = -Math.PI / 2; crema.position.y = 9.62;
  g.add(slab, pad, disp, scr, mug, handle, coffee, crema);
  return shadow(g);
}

/* ── Smart ring ────────────────────────────────────────────── */
export function smartRing() {
  const g = new THREE.Group();
  const band = mesh(lathe([[7.2, -2.4], [8.6, -2.2], [9.0, 0], [8.6, 2.2], [7.2, 2.4], [7.0, 0], [7.2, -2.4]], 160), M.metal(0xcfd4de, 0.14));
  const inner = mesh(lathe([[7.05, -2.2], [7.0, 0], [7.05, 2.2]], 160), M.plastic(0x2a2734, 0.4)); (inner.material as THREE.Material).side = THREE.BackSide;
  const gem = mesh(rbox(4, 1.2, 3, 0.55), M.plastic(0x3d4bff, 0.2)); gem.position.set(0, 9.1, 0);
  const dot = mesh(new THREE.SphereGeometry(0.4, 24, 16), M.glow(0x7fffd0, 2.5)); dot.position.set(0, 9.75, 0.6);
  g.add(band, inner, gem, dot); g.rotation.x = Math.PI / 2 - 0.35;
  return shadow(g);
}

/* ── Weather puck ──────────────────────────────────────────── */
export function weatherPuck() {
  const g = new THREE.Group();
  const body = mesh(lathe([[0, 0], [8.6, 0], [9.2, 0.6], [9.4, 2.4], [9.0, 4.2], [8.0, 5], [0, 5]]), M.ceramic(0xf7f6fa));
  const glowRing = mesh(new THREE.TorusGeometry(9.25, 0.32, 16, 128), M.glow(0x7fcbff, 2.2)); glowRing.rotation.x = Math.PI / 2; glowRing.position.y = 0.9;
  const face = canvasTex(512, 512, (c) => {
    c.fillStyle = "#14121e"; c.beginPath(); c.arc(256, 256, 256, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffd23f"; c.beginPath(); c.arc(200, 210, 70, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#ffffff"; c.beginPath(); c.arc(270, 250, 62, 0, Math.PI * 2); c.arc(330, 262, 50, 0, Math.PI * 2); c.arc(210, 270, 44, 0, Math.PI * 2); c.fill(); c.fillRect(210, 270, 120, 42);
    c.font = "800 96px system-ui"; c.textAlign = "center"; c.fillText("21°", 256, 420);
  });
  const screen = mesh(new THREE.CircleGeometry(6.6, 96), new THREE.MeshStandardMaterial({ color: 0, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 1.2, roughness: 0.15 }));
  screen.rotation.x = -Math.PI / 2; screen.position.y = 5.02;
  g.add(body, glowRing, screen);
  return shadow(g);
}

/* ── Soil sensor in a pot ──────────────────────────────────── */
export function sensorPot() {
  const g = new THREE.Group();
  const pot = mesh(lathe([[0, 0], [5.6, 0], [6.0, 0.4], [7.4, 9.5], [8.0, 9.6], [8.0, 11], [7.6, 11.2], [7.0, 10.6], [0, 10.6]]), new THREE.MeshPhysicalMaterial({ color: 0xd9774a, roughness: 0.82 }));
  const soil = mesh(new THREE.CylinderGeometry(7, 7, 0.4, 64), new THREE.MeshPhysicalMaterial({ color: 0x3b2618, roughness: 1 })); soil.position.y = 10.4;
  const p = plant(1.05); p.position.y = 10.5;
  const stake = mesh(new THREE.CylinderGeometry(0.35, 0.35, 9, 24), M.plastic(0xffffff)); stake.position.set(4, 13, 1.5);
  const head = mesh(rbox(4.4, 3, 1.4, 0.4), M.plastic(0xffffff)); head.position.set(4, 18.5, 1.5);
  const panelTex = canvasTex(256, 192, (c) => { c.fillStyle = "#1a2a6e"; c.fillRect(0, 0, 256, 192); c.strokeStyle = "#5b74d6"; c.lineWidth = 3; for (let x = 0; x <= 256; x += 64) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 192); c.stroke(); } for (let y = 0; y <= 192; y += 48) { c.beginPath(); c.moveTo(0, y); c.lineTo(256, y); c.stroke(); } });
  const panel = mesh(new THREE.PlaneGeometry(3.8, 2.4), new THREE.MeshPhysicalMaterial({ map: panelTex, roughness: 0.15, clearcoat: 1 })); panel.position.set(4, 18.5, 2.21);
  const led = mesh(new THREE.SphereGeometry(0.22, 16, 12), M.glow(0x3ddc97, 3)); led.position.set(5.6, 17.4, 2.2);
  g.add(pot, soil, p, stake, head, panel, led);
  return shadow(g);
}

/* ── Sunseeker, the real design ────────────────────────────── */
export async function sunseeker() {
  const gltf = await new GLTFLoader().loadAsync("/demo/sunseeker.glb");
  const obj = gltf.scene;
  obj.rotation.x = -Math.PI / 2; // CAD is Z-up
  const mats: Record<string, THREE.Material> = {
    chassis: M.plastic(0xf6f4f9, 0.34),
    tank: new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transmission: 1, roughness: 0.06, thickness: 8, ior: 1.33, attenuationColor: new THREE.Color(0x7fcbff), attenuationDistance: 60 }),
    bezel: M.plastic(0x3ddc97, 0.3),
    pot: new THREE.MeshPhysicalMaterial({ color: 0xff8fc7, roughness: 0.42, clearcoat: 0.6 }),
    wheel: M.rubber(0x1f1d26),
  };
  const wheels: THREE.Object3D[] = [];
  obj.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return;
    if (/leaves|stem/.test(m.name)) { m.userData.drop = true; return; }
    const k = m.name.includes("tank") ? "tank" : m.name.includes("bezel") ? "bezel" : m.name.includes("pot") ? "pot" : m.name.includes("wheel") ? "wheel" : "chassis";
    m.material = mats[k]; m.castShadow = k !== "tank"; m.receiveShadow = true;
    if (k === "wheel") wheels.push(m);
  });
  const doomed: THREE.Object3D[] = []; obj.traverse((o) => { if (o.userData.drop) doomed.push(o); }); doomed.forEach((o) => o.removeFromParent());
  const holder = new THREE.Group(); holder.add(obj);
  const box = new THREE.Box3().setFromObject(holder); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  const s = 22 / Math.max(size.x, size.z); // about 22 cm across on screen
  obj.position.sub(new THREE.Vector3(c.x, box.min.y, c.z)); holder.scale.setScalar(s);
  const root = new THREE.Group(); root.add(holder);
  const top = (box.max.y - box.min.y) * s;
  const p = plant(1.1); p.position.y = top - 1.5; root.add(p);
  return Object.assign(root, { parts: { wheels, plant: p, top } });
}

/* ── Parcel ────────────────────────────────────────────────── */
export function parcel() {
  const g = new THREE.Group();
  const card = new THREE.MeshPhysicalMaterial({ color: 0xd9a86c, roughness: 0.85 });
  const box = mesh(rbox(20, 13, 16, 0.6), card); box.position.y = 6.5;
  const tape = M.plastic(0xffd23f, 0.4);
  const t1 = mesh(rbox(3, 13.1, 16.1, 0.2), tape); t1.position.y = 6.5;
  const t2 = mesh(rbox(20.1, 13.1, 3, 0.2), tape); t2.position.y = 6.5;
  const bow = new THREE.Group();
  [-1, 1].forEach((s) => { const l = mesh(new THREE.TorusGeometry(2, 0.55, 16, 48), tape); l.position.set(s * 2, 14, 0); l.rotation.set(0, 0, s * 0.4); l.scale.set(1, 0.7, 1); bow.add(l); });
  const knot = mesh(new THREE.SphereGeometry(0.9, 24, 16), tape); knot.position.y = 13.6; bow.add(knot);
  g.add(box, t1, t2, bow);
  return shadow(g);
}
