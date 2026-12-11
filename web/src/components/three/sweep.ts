// Studio backdrop colours. Kept apart from the 3D code so pages can use them without loading three.js.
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

