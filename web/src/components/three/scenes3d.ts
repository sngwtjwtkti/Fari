// The hero film in real-time 3D. Each scene builds its objects once, then `update(t)` poses everything for time t.
import * as THREE from "three";
import { clamp, ease, lerp, seg } from "../clips/engine";
import type { Stage } from "./stage";
import * as Mdl from "./models";

export type Label = { text: string; at: THREE.Vector3; show: number; tone: "ok" | "no" | "info" | "alert" };
export type Scene3D = {
  root: THREE.Group;
  update: (t: number) => void;
  labels?: (t: number) => Label[];
  bg: (t: number) => string;
};

const drop = (t: number, a: number, b: number, from: number) => lerp(from, 0, ease.spring(seg(t, a, b)));
const popS = (t: number, a: number, b: number) => Math.max(0.0001, ease.back(seg(t, a, b)));
const col = (a: number, b: number, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k));

function look(s: Stage, pos: [number, number, number], at: [number, number, number]) {
  s.camera.position.set(...pos); s.camera.lookAt(...at);
}
function studio(s: Stage, key = 2.4, keyColor = 0xffffff, env = 0.85, shadow = 0.22) {
  s.key.intensity = key * 0.55; s.key.color.set(keyColor); s.scene.environmentIntensity = env * 0.7;
  (s.floor.material as THREE.ShadowMaterial).opacity = shadow; s.bloom.strength = 0.4;
}

/* 1. Sunrise lamp */
function lampScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const table = Mdl.tableTop(76, 36);
  const lamp = Mdl.lamp(); lamp.position.set(-5, 0, 0);
  const clock = Mdl.clockDisplay(); clock.position.set(9, 2.1, 9); clock.rotation.y = -0.45;
  const tableG = new THREE.Group(); tableG.add(table);
  root.add(tableG, lamp, clock);
  const { dome, bulbMat, light, base, ring } = lamp.parts;
  return {
    root,
    bg: (t) => { const k = ease.inOut(seg(t, 3.1, 5.4)); return `radial-gradient(120% 90% at 70% 20%, ${col(0x3b2d86, 0xfff1d6, k).getStyle()} 0%, ${col(0x1d1546, 0xffb98a, k).getStyle()} 70%)`; },
    update: (t) => {
      const k = ease.inOut(seg(t, 3.1, 5.4)), on = seg(t, 2.9, 3.4);
      tableG.position.y = drop(t, .1, 1.1, -40);
      const bd = drop(t, .6, 1.5, 50); base.position.y = bd; ring.position.y = 2.2 + bd;
      dome.position.y = drop(t, 1.0, 2.0, 60);
      clock.scale.setScalar(popS(t, 1.3, 1.8));
      clock.set(t > 3.0 ? "7:00" : "6:59", t > 3.0 ? "#ffd23f" : "#ff8fc7");
      lamp.parts.bulb.visible = t > 2.85;
      bulbMat.emissive.copy(col(0xff5a2a, 0xffe3a6, k)); bulbMat.emissiveIntensity = on * lerp(3, 5, k);
      light.color.copy(col(0xff6a33, 0xffd9a0, k)); light.intensity = on * lerp(90, 160, k);
      studio(s, lerp(0.35, 2.6, k), col(0x7f86ff, 0xffd7a8, k).getHex(), lerp(0.18, 0.95, k), lerp(0.12, 0.26, k));
      s.key.position.set(lerp(-40, 40, k), lerp(20, 60, k), 30);
      s.bloom.strength = 0.3 + on * 0.35;
      look(s, [Math.sin(t * 0.16) * 8, 22, 62], [0, 6.5, 0]);
    },
  };
}

/* 2. Cat feeder that knows whose turn it is */
function feederScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const f = Mdl.feeder();
  const tagA = Mdl.tag(0xd9b25a), tagB = Mdl.tag(0xc7ccd6);
  tagA.scale.setScalar(1.7); tagB.scale.setScalar(1.7);
  root.add(f, tagA, tagB);
  const { lids, ledMat, kibble } = f.parts;
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 30% 15%, #e9fff4 0%, #a9e9c9 78%)",
    update: (t) => {
      f.position.y = drop(t, .1, 1.1, 40);
      lids.forEach((l) => l.scale.setScalar(popS(t, .9, 1.4)));
      const a = ease.out(seg(t, 2.0, 3.0)), b = ease.out(seg(t, 4.3, 5.2));
      tagA.position.set(lerp(-56, -15.5, a), 13 + Math.sin(t * 3) * 0.6, 13); tagA.rotation.y = Math.sin(t * 2) * 0.3 + 0.4;
      tagB.position.set(lerp(56, 15.5, b), 13 + Math.sin(t * 3 + 1) * 0.6, 13); tagB.rotation.y = -Math.sin(t * 2) * 0.3 - 0.4;
      tagA.visible = t > 1.9; tagB.visible = t > 4.2;
      const green = t > 3.0 && t < 4.4, red = t > 5.05 && t < 5.95;
      ledMat.emissive.set(red ? 0xff3d5a : 0x3ddc97); ledMat.emissiveIntensity = green || red ? 3 + Math.sin(t * 20) * 0.4 : 0.1;
      const open = ease.back(seg(t, 3.35, 3.85)) * (1 - ease.inOut(seg(t, 6.4, 6.9)));
      lids[0].rotation.x = -open * 0.95;
      const deny = seg(t, 5.2, 6.0);
      lids[1].rotation.z = deny > 0 && deny < 1 ? Math.sin(deny * Math.PI * 8) * 0.05 * (1 - deny) : 0;
      kibble.children.forEach((k, i) => {
        const p = seg(t, 3.6 + i * 0.05, 4.3 + i * 0.05);
        k.visible = p > 0;
        const bx = -5.6 + Math.cos(i * 2.4) * (1 + (i % 4) * 0.6), bz = Math.sin(i * 2.4) * (1 + (i % 4) * 0.6);
        k.position.set(bx, 7.4 + (i % 3) * 0.5 + (1 - ease.spring(p)) * 16, bz);
        k.rotation.set(i, p * 6 + i, i * 0.5);
      });
      studio(s, 2.4, 0xfff4ea, 0.8, 0.3); s.bloom.strength = 0.35;
      look(s, [Math.sin(t * 0.18) * 12, 34, 84], [0, 6, 0]);
    },
    labels: (t) => [
      { text: "Mochi's tag: it's her turn", at: tagA.position.clone().add(new THREE.Vector3(0, 4.5, 0)), show: ease.back(seg(t, 3.4, 3.8)) * (1 - seg(t, 4.6, 5)), tone: "ok" },
      { text: "Biscuit: not your turn", at: tagB.position.clone().add(new THREE.Vector3(0, 4.5, 0)), show: ease.back(seg(t, 5.3, 5.7)) * (1 - seg(t, 6.5, 6.9)), tone: "no" },
    ],
  };
}

/* 3. Bike light that brightens when you brake */
function bikeDist(t: number) { if (t < 3.6) return 300 * t; const d = Math.min(t - 3.6, 1); return 1080 + 300 * d - 150 * d * d; }
function bikeScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const R = 30;
  const hubP = new THREE.Vector3(22, R + 1.9, -18);
  const wh = Mdl.wheel(R); wh.position.copy(hubP);
  const paint = Mdl.M.paint(0x3d4bff);
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => {
    const len = a.distanceTo(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 40), m);
    c.position.copy(a).add(b).multiplyScalar(0.5); c.lookAt(b); c.rotateX(Math.PI / 2); c.castShadow = true; return c;
  };
  const stays = [-3.4, 3.4].map((z) => tube(new THREE.Vector3(hubP.x, hubP.y, hubP.z + z), new THREE.Vector3(1, 58, -4 + z * 0.25), 1.15, paint));
  const post = tube(new THREE.Vector3(5, 30, -4), new THREE.Vector3(-4, 96, -4), 1.7, Mdl.M.plastic(0x1a1822, 0.2));
  const light = Mdl.bikeLight(); light.position.set(-0.2, 66, -1.4); light.rotation.z = 0.135; light.scale.setScalar(1.25);
  root.add(wh, ...stays, post, light);
  const { lensMat, ledMat, glow } = light.parts;
  return {
    root,
    bg: (t) => { const br = seg(t, 3.6, 3.8) * (1 - seg(t, 5.8, 6.8) * 0.7); return `radial-gradient(110% 90% at 45% 30%, ${col(0x8a5fd9, 0xff7aa8, br * 0.6).getStyle()} 0%, ${col(0x3b2a8a, 0x5a2a7a, br).getStyle()} 75%)`; },
    update: (t) => {
      const d = bikeDist(t);
      wh.scale.setScalar(popS(t, .1, .8)); wh.rotation.z = -d / R;
      [...stays, post].forEach((m) => m.scale.setScalar(Math.max(0.0001, ease.out(seg(t, .5, 1.3)))));
      light.scale.setScalar(1.15 * popS(t, 1.2, 1.8));
      const brake = seg(t, 3.6, 3.75), fade = 1 - seg(t, 5.8, 6.8) * 0.75;
      const blink = t > 2 ? (Math.sin(t * 9) > 0 ? 1 : 0.25) : 0;
      const b = brake > 0 ? brake * fade : blink * 0.4;
      lensMat.emissiveIntensity = 0.15 + b * 3; ledMat.emissiveIntensity = 0.4 + b * 9;
      glow.intensity = b * 260;
      studio(s, 1.6, 0xffe3f0, 0.7, 0.24); s.bloom.strength = 0.3 + b * 0.6;
      const shake = brake > 0 && brake < 1 ? Math.sin(t * 90) * 0.25 : 0;
      look(s, [-14 + Math.sin(t * 0.2) * 5 + shake, 70, 92], [4, 56, -6]);
    },
    labels: (t) => [{ text: "Braking: 4× brighter", at: light.position.clone().add(new THREE.Vector3(-10, 9, 0)), show: ease.back(seg(t, 3.75, 4.1)) * (1 - seg(t, 6.3, 6.8)), tone: "alert" }],
  };
}

/* 4. Sunseeker: the real design, driving into the sun */
async function potScene(s: Stage): Promise<Scene3D> {
  const root = new THREE.Group();
  const desk = Mdl.tableTop(110, 50);
  const bot = await Mdl.sunseeker();
  const { plant, top } = bot.parts;
  const gobo = Mdl.canvasTex(512, 512, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, 512, 512);
    const g = c.createRadialGradient(256, 256, 40, 256, 256, 250); g.addColorStop(0, "#fff"); g.addColorStop(1, "#000");
    c.fillStyle = g; c.fillRect(60, 60, 392, 392);
    c.fillStyle = "#000"; c.fillRect(246, 40, 20, 432); c.fillRect(40, 246, 432, 20);
  });
  const sun = new THREE.SpotLight(0xffd59a, 0, 400, 0.33, 0.5, 1.2);
  sun.map = gobo; sun.position.set(70, 120, -40); sun.target.position.set(18, 0, 0); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 6;
  const drops = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), Mdl.M.glass(0x9fdcff, 0.02)); m.scale.y = 1.4; return m; });
  root.add(desk, bot, sun, sun.target, ...drops);
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 75% 10%, #fffbe9 0%, #ffe39a 75%)",
    update: (t) => {
      desk.position.y = -1.3 + drop(t, .1, 1.0, -40);
      bot.position.y = drop(t, .6, 1.5, 50);
      const move = ease.inOut(seg(t, 2.1, 4.2));
      bot.position.x = lerp(-22, 16, move); bot.rotation.y = Math.sin(move * Math.PI) * 0.25;
      plant.scale.setScalar(popS(t, 1.2, 2.0));
      const sunK = ease.out(seg(t, 3.8, 4.6));
      (plant.userData.leaves as THREE.Object3D[]).forEach((l, i) => { (l.children[0] as THREE.Mesh).rotation.x = (l.userData.base ?? -0.3) - 0.45 * (1 - sunK) + Math.sin(t * 2 + i) * 0.03 * sunK; });
      sun.intensity = 1.5e4 * (0.55 + 0.45 * sunK);
      drops.forEach((d, i) => { const p = seg(t, 4.7 + i * 0.2, 5.3 + i * 0.2); d.visible = p > 0 && p < 1; d.position.set(bot.position.x - 1 + i, top + 12 - p * 11, 1); });
      studio(s, 0.9, 0xfff0d8, 0.75, 0.25); s.bloom.strength = 0.25;
      look(s, [Math.sin(t * 0.15) * 10 - 2, 54, 122], [-2, 8, 0]);
    },
    labels: (t) => [{ text: "Found the sun. Watering.", at: new THREE.Vector3(bot.position.x, top + 18, 0), show: ease.back(seg(t, 4.5, 4.9)) * (1 - seg(t, 6.4, 6.9)), tone: "ok" }],
  };
}

/* 5. E-paper sign that knows you're in a meeting */
function signScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const d = Mdl.door(); d.position.set(0, 50, -2.4);
  const sign = Mdl.doorSign(); sign.position.set(-2, 74, 0.9); const S0 = 1.35;
  root.add(d, sign);
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 30% 10%, #ffffff 0%, #ddd3ff 75%)",
    update: (t) => {
      d.position.y = 50 + drop(t, .1, 1.0, -120);
      sign.scale.setScalar(S0 * popS(t, .9, 1.5));
      sign.draw(t < 3.75 ? "free" : t < 3.9 ? "dark" : t < 4.05 ? "light" : t < 4.18 ? "dark" : "busy");
      studio(s, 2.2, 0xfff6ea, 0.95, 0.0); s.bloom.strength = 0.2;
      s.key.position.set(40, 120, 60);
      look(s, [14 + Math.sin(t * 0.18) * 6, 80, 92], [-1, 71, 0]);
    },
    labels: (t) => [
      { text: "Calendar: Team meeting, now", at: new THREE.Vector3(14, 86, 2), show: ease.back(seg(t, 2.3, 2.7)) * (1 - seg(t, 3.5, 3.8)), tone: "info" },
      { text: "Door says: do not disturb", at: new THREE.Vector3(-2, 60, 2), show: ease.back(seg(t, 4.4, 4.8)) * (1 - seg(t, 6.4, 6.9)), tone: "alert" },
    ],
  };
}

/* Step clip: the lamp comes apart, every part is checked, it goes back together and lights up */
function explodeScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const l = Mdl.lamp();
  root.add(l);
  const { base, dome, ring, bulb, bulbMat, light } = l.parts;
  bulb.visible = true;
  dome.material = new THREE.MeshPhysicalMaterial({ color: 0xfff3e6, roughness: 0.28, transmission: 0.55, thickness: 4, ior: 1.45, clearcoat: 1, attenuationColor: new THREE.Color(0xffc9a8), attenuationDistance: 8 });
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 30% 10%, #fff4fa 0%, #ffd1e8 78%)",
    update: (T) => {
      const t = T % 6;
      const apart = ease.inOut(seg(t, .3, 1.4)) * (1 - ease.inOut(seg(t, 3.6, 4.6)));
      dome.position.y = apart * 9; bulb.position.y = 7 + apart * 4.5; ring.position.y = 2.2 + apart * 2.2; base.position.y = 0;
      l.rotation.y = T * 0.35;
      const lit = seg(t, 4.5, 4.9) * (1 - seg(t, 5.6, 6));
      bulbMat.emissive.set(0xffc27a); bulbMat.emissiveIntensity = lit * 3.2; light.intensity = lit * 60;
      studio(s, 1.5, 0xffffff, 0.65, 0.2); s.bloom.strength = 0.3;
      look(s, [0, 22, 66], [0, 9, 0]);
    },
    labels: (T) => {
      const t = T % 6, out = 1 - seg(t, 3.4, 3.7);
      return [
        { text: "Fits", at: new THREE.Vector3(8, 20, 0), show: ease.back(seg(t, 1.5, 1.9)) * out, tone: "ok" },
        { text: "Strong enough", at: new THREE.Vector3(-9, 13, 0), show: ease.back(seg(t, 1.9, 2.3)) * out, tone: "ok" },
        { text: "Safe to touch", at: new THREE.Vector3(9, 6, 0), show: ease.back(seg(t, 2.3, 2.7)) * out, tone: "ok" },
      ];
    },
  };
}

/* Step clip: a parcel arrives, opens, and the thing rises out glowing */
function parcelScene(s: Stage): Scene3D {
  const root = new THREE.Group();
  const p = Mdl.parcel();
  const l = Mdl.lamp(); l.scale.setScalar(0.85);
  root.add(p, l);
  const lidParts = p.children.slice(3); // bow
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 70% 10%, #fffbea 0%, #ffe28a 78%)",
    update: (T) => {
      const t = T % 6.5;
      const fly = seg(t, .2, 1.3);
      p.position.set(lerp(-90, 0, ease.out(fly)), Math.max(0, Math.sin(fly * Math.PI) * 26) + (1 - ease.spring(seg(t, 1.2, 1.9))) * 0, 0);
      p.rotation.z = (1 - ease.out(fly)) * 0.6; p.rotation.y = -0.4;
      const squash = Math.sin(seg(t, 1.25, 1.6) * Math.PI) * 0.12;
      p.scale.set(1 + squash, 1 - squash, 1 + squash);
      const open = ease.back(seg(t, 2.0, 2.5));
      lidParts.forEach((m) => { m.position.y = open * 12; m.rotation.z = open * 0.6; (m as THREE.Object3D).visible = open < 0.98; });
      const rise = ease.back(seg(t, 2.4, 3.2)) * (1 - ease.inOut(seg(t, 5.7, 6.3)));
      l.visible = t > 2.3; l.position.set(0, 6 + rise * 10, 0); l.rotation.y = T * 0.6;
      l.parts.bulbMat.emissive.set(0xffc27a); l.parts.bulbMat.emissiveIntensity = rise * 3.2; l.parts.light.intensity = rise * 80;
      studio(s, 2.2, 0xfff6e0, 0.9, 0.25); s.bloom.strength = 0.4;
      look(s, [30, 48, 118], [0, 13, 0]);
    },
    labels: (T) => { const t = T % 6.5; return [{ text: "Delivered", at: new THREE.Vector3(0, 34, 0), show: ease.back(seg(t, 3.2, 3.6)) * (1 - seg(t, 5.6, 6)), tone: "ok" }]; },
  };
}

/* Proof clip: Sunseeker wandering a desk, never closer to the edge than it should be */
async function triesScene(s: Stage): Promise<Scene3D> {
  const root = new THREE.Group();
  const desk = Mdl.tableTop(76, 46); desk.position.y = -1.3;
  const bot = await Mdl.sunseeker(); bot.scale.setScalar(0.55);
  const spot = new THREE.Mesh(new THREE.CircleGeometry(12, 64), new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.55, depthWrite: false }));
  spot.rotation.x = -Math.PI / 2; spot.position.y = 0.05;
  root.add(desk, bot); void spot;
  const tri = (v: number, span: number) => { const k = ((v % (2 * span)) + 2 * span) % (2 * span); return k < span ? k : 2 * span - k; };
  return {
    root,
    bg: () => "radial-gradient(120% 90% at 50% 0%, #fff7ef 0%, #ffd9b8 78%)",
    update: (T) => {
      const x = -28 + tri(T * 13, 56), z = -14 + tri(T * 9 + 7, 28);
      const nx = -28 + tri((T + .05) * 13, 56), nz = -14 + tri((T + .05) * 9 + 7, 28);
      bot.position.set(x, 0, z); bot.rotation.y = Math.atan2(nx - x, nz - z);
      spot.position.x = Math.sin(T * .4) * 22; spot.position.z = Math.cos(T * .3) * 10;
      studio(s, 2.0, 0xfff3e0, 0.85, 0.28); s.bloom.strength = 0.2;
      look(s, [0, 118, 88], [0, -4, 0]);
    },
  };
}

export const SCENE_IDS = ["lamp", "feeder", "bike", "pot", "sign"] as const;
export async function buildScene(id: string, s: Stage): Promise<Scene3D> {
  switch (id) {
    case "lamp": return lampScene(s);
    case "feeder": return feederScene(s);
    case "bike": return bikeScene(s);
    case "pot": return potScene(s);
    case "explode": return explodeScene(s);
    case "parcel": return parcelScene(s);
    case "tries": return triesScene(s);
    default: return signScene(s);
  }
}
