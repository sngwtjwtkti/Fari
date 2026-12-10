import Link from "next/link";
import { ModelViewer } from "@/components/workspace/ModelViewer";

// The hero object: Sunseeker's real CAD turning slowly, marked up like a drawing on the bench.
// Every measurement here comes from the CAD and physics reports.
const NOTES = [
  { id: "a", label: "8 edge sensors", sub: "stops 34 mm before any edge", x: 4, y: 16, to: [36, 52] },
  { id: "b", label: "480 ml water ring", sub: "8 waterings per fill", x: 70, y: 10, to: [60, 40] },
  { id: "c", label: "1.94 kg", sub: "plant, water and all", x: 74, y: 70, to: [62, 62] },
];

export function Specimen() {
  return (
    <figure className="specimen">
      <div className="specimen-stage">
        <ModelViewer src="/demo/sunseeker.glb" label="Sunseeker, a self-driving plant pot, shown in 3D" variant="hero" />
        <svg className="specimen-leaders" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {NOTES.map((n) => (
            <g key={n.id}>
              <line x1={n.x < 50 ? n.x + 15 : n.x} y1={n.y + 7} x2={n.to[0]} y2={n.to[1]} />
              <circle cx={n.to[0]} cy={n.to[1]} r=".7" />
            </g>
          ))}
          <line x1="18" x2="82" y1="93" y2="93" />
          <line x1="18" x2="18" y1="90" y2="96" /><line x1="82" x2="82" y1="90" y2="96" />
        </svg>
        {NOTES.map((n) => (
          <span key={n.id} className="note" style={{ left: `${n.x}%`, top: `${n.y}%` }}>
            <strong>{n.label}</strong><span>{n.sub}</span>
          </span>
        ))}
        <span className="note note-dim num" style={{ left: "50%", top: "93%" }}>Ø 180 mm</span>
      </div>
      <figcaption>
        <span><strong>Sunseeker</strong> was described in one sentence, then designed and proven on Fari.</span>
        <Link href="/make/demo" className="btn btn-ghost btn-s">Open the project</Link>
      </figcaption>
    </figure>
  );
}
