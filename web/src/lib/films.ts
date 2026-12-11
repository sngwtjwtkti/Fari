// The product films on Home. Rendered in code with Blender (films/scenes.py), shown as wild starting points.
export type Film = { id: string; name: string; line: string; brief: string; tint: string };
export const FILMS: Film[] = [
  { id: "levitate", name: "Luna", line: "A lamp that floats.", tint: "#6f7dff",
    brief: "A bedside lamp shaped like the moon that floats above a walnut base with magnets, slowly turns, and glows brighter as my alarm gets closer." },
  { id: "ferro", name: "Pulse", line: "A speaker you can see.", tint: "#ff8fc7",
    brief: "A small speaker with black ferrofluid in a glass tube that dances and spikes to the beat of the music." },
  { id: "ring", name: "Halo", line: "Titanium. Feels your heartbeat.", tint: "#3ddc97",
    brief: "A titanium smart ring that tracks my heart rate and sleep, with three tiny lights that pulse with my heartbeat." },
  { id: "clock", name: "Prism", line: "Time, suspended in glass.", tint: "#8f9bff",
    brief: "A solid glass cube desk clock where the time floats in the middle of the glass, glowing softly." },
];
