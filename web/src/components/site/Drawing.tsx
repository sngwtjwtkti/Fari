import Image from "next/image";

// Each kind of thing, rendered from Fari's own 3D models (see components/three/models.ts, rendered by /lab/object).
export const TINT: Record<string, string> = {
  pets: "var(--mint-w)", home: "var(--sky-w)", desk: "var(--pink-w)", kids: "var(--sun-w)",
  garden: "#e3f8d6", kitchen: "var(--orange-w)", outdoors: "var(--lilac-w)", wearables: "#e6e8ff", sunseeker: "#fff1c2",
};
const ALT: Record<string, string> = {
  pets: "A smart cat feeder with two lidded steel bowls and a camera", home: "A round weather display showing 21 degrees", desk: "An e-paper door sign that says Come in",
  kids: "A glowing sunrise lamp", garden: "A plant pot with a small solar soil sensor", kitchen: "A coffee scale with a mug on it",
  outdoors: "A glowing bike rear light", wearables: "A smart ring", sunseeker: "Sunseeker, a plant pot that drives itself",
};

export function Drawing({ kind, className, decorative = true }: { kind: string; className?: string; decorative?: boolean }) {
  const k = ALT[kind] ? kind : "desk";
  return <Image src={`/objects/${k}.webp`} alt={decorative ? "" : ALT[k]} width={720} height={720} className={`drw obj ${className ?? ""}`} sizes="(max-width: 760px) 70vw, 360px" />;
}
