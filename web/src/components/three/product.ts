// Turns the engine's raw CAD (plain meshes, Z-up, millimetres, no materials) into something that
// looks like a real product: named parts get real materials, soft creased normals, and a size that
// sits right on the render stage.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { M } from "./models";

// One backdrop per project, picked from its id so it never changes.
export const SWEEPS = [
  { name: "sun", wall: "#fff3c4", floor: "#ffe48a", accent: 0xffc21a, shadow: 0x7a5200 },
  { name: "pink", wall: "#ffe6f2", floor: "#ffc6e0", accent: 0xff6fb5, shadow: 0x7a1d4c },
  { name: "mint", wall: "#ddf8ea", floor: "#b2efcf", accent: 0x22c97f, shadow: 0x0c5a38 },
  { name: "sky", wall: "#e3f3ff", floor: "#bfe2ff", accent: 0x4fb2ff, shadow: 0x0f4a7a },
  { name: "lilac", wall: "#eeeaff", floor: "#d6ccff", accent: 0x8f78ff, shadow: 0x34207a },
  { name: "peach", wall: "#ffeede", floor: "#ffd2ad", accent: 0xff8a3d, shadow: 0x7a3300 },
] as const;
export type Sweep = (typeof SWEEPS)[number];

export function sweepFor(id: string): Sweep {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return SWEEPS[h % SWEEPS.length];
}

const HIDE = /keepout|tape|_pad|keeper|clearance|envelope|ghost|zone|leaves|stem/i;
const RUBBER = /wheel|foot|feet|rubber|grip|bumper|tyre|tire|gasket|o_?ring/i;
const GLOW = /\bled\b|^led|_led|emitter|bulb|light_?source|neopixel|ring_?light/i;
const FROST = /glare|diffus|lens|window|shade|clear|acrylic|cover_?glass|dome|tank/i;
const METAL = /metal|heat|spreader|sink|screw|bolt|nut|axle|shaft|spring|hinge|magnet|alu/i;
const BOARD = /pcb|board|carrier/i;
const CHIP = /mcu|chip|driver|radar|sensor|module|ntc|battery|cell|esp|motor|servo|speaker|mic/i;
const STRUCT = /post|pod|housing|body|case|shell|enclosure|base|frame|arm|stand|box|bracket|mount/i;
const ACCENT = /lid|cap|top|bezel|trim|button|knob|dial|ring|handle|strap|accent|head_lid|cover/i;

export async function productFromGlb(src: string, sweep: Sweep) {
  if (src.endsWith("/demo/sunseeker.glb")) {
    const { sunseeker } = await import("./models");
    const root = await sunseeker();
    const b = new THREE.Box3().setFromObject(root), sz = b.getSize(new THREE.Vector3());
    return { root, height: sz.y, width: Math.max(sz.x, sz.z) };
  }
  const gltf = await new GLTFLoader().loadAsync(src);
  const obj = gltf.scene;
  obj.rotation.x = -Math.PI / 2; // CAD is Z-up

  const mats = {
    shell: M.plastic(0xf5f3f8, 0.36),
    accent: M.plastic(sweep.accent, 0.3),
    rubber: M.rubber(0x24222b),
    glow: M.glow(0xffe2a8, 2.6),
    frost: M.frost(0xffffff, 0.55),
    metal: M.metal(0xc9ccd4, 0.28),
    board: M.plastic(0x1d6b4f, 0.5),
    chip: M.plastic(0x2a2833, 0.45),
  };
  const drop: THREE.Object3D[] = [];
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const n = m.name || m.parent?.name || "";
    if (HIDE.test(n)) { drop.push(m); return; }
    const k = RUBBER.test(n) ? "rubber" : GLOW.test(n) ? "glow" : FROST.test(n) ? "frost"
      : STRUCT.test(n) && !ACCENT.test(n) ? "shell" : METAL.test(n) ? "metal"
      : BOARD.test(n) ? "board" : CHIP.test(n) ? "chip" : ACCENT.test(n) ? "accent" : "shell";
    try { m.geometry = toCreasedNormals(m.geometry, Math.PI / 5); } catch { m.geometry.computeVertexNormals(); }
    m.material = mats[k];
    m.castShadow = k !== "frost" && k !== "glow";
    m.receiveShadow = true;
  });
  drop.forEach((o) => o.removeFromParent());

  // stand it on the floor, about 24 units across, whatever size the CAD is
  const holder = new THREE.Group(); holder.add(obj);
  const box = new THREE.Box3().setFromObject(holder);
  const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const s = 24 / Math.max(size.x, size.y, size.z);
  obj.position.sub(new THREE.Vector3(c.x, box.min.y, c.z));
  holder.scale.setScalar(s);
  return { root: holder, height: size.y * s, width: Math.max(size.x, size.z) * s };
}

// Frame a product of a given height/width for a camera with this aspect ratio.
export function frame(cam: THREE.PerspectiveCamera, height: number, width: number, zoom = 1) {
  const r = Math.sqrt(height * height + 2 * width * width) * 0.5;
  const fov = (cam.fov * Math.PI) / 180;
  const fit = Math.min(1, cam.aspect);
  const dist = (r / Math.tan(fov / 2) / fit) * 1.35 * zoom;
  const target = new THREE.Vector3(0, height * 0.5, 0);
  cam.position.set(dist * 0.62, target.y + dist * 0.34, dist * 0.78);
  cam.lookAt(target);
  return target;
}
