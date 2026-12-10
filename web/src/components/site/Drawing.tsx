// Blueprint line drawings for each category: ink lines, one yellow dimension, like a drafter's sheet.
const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

const SHAPES: Record<string, { body: React.ReactNode; dim: React.ReactNode }> = {
  pets: {
    body: <g {...S}><ellipse cx="150" cy="170" rx="90" ry="22" /><path d="M60 170v26c0 12 40 22 90 22s90-10 90-22v-26" /><ellipse cx="150" cy="168" rx="58" ry="12" /><path d="M110 150V88c0-10 18-18 40-18s40 8 40 18v62" /><ellipse cx="150" cy="88" rx="40" ry="10" /><circle cx="150" cy="116" r="9" /><circle cx="150" cy="116" r="3.5" /></g>,
    dim: <><path d="M60 236h180M60 230v12M240 230v12" /><text x="150" y="256">Ø 180 mm</text></>,
  },
  home: {
    body: <g {...S}><rect x="70" y="60" width="160" height="150" rx="34" /><rect x="96" y="86" width="108" height="72" rx="12" /><path d="M110 124h20l10-18 14 34 10-16h26" /><circle cx="150" cy="184" r="7" /></g>,
    dim: <><path d="M250 60v150M244 60h12M244 210h12" /><text x="276" y="140" transform="rotate(90 276 140)">120 mm</text></>,
  },
  desk: {
    body: <g {...S}><rect x="62" y="54" width="176" height="122" rx="10" /><rect x="76" y="68" width="148" height="94" rx="4" /><circle cx="150" cy="112" r="22" /><path d="M140 112l7 7 14-14" /><path d="M120 176l-14 40M180 176l14 40M96 216h108" /></g>,
    dim: <><path d="M62 38h176M62 32v12M238 32v12" /><text x="150" y="26">148 × 105 mm</text></>,
  },
  kids: {
    body: <g {...S}><path d="M150 52c46 0 74 34 74 76 0 26-12 42-28 52H104c-16-10-28-26-28-52 0-42 28-76 74-76z" /><path d="M104 180h92v20c0 8-8 14-18 14h-56c-10 0-18-6-18-14z" /><path d="M126 110c8-14 40-14 48 0" /><circle cx="150" cy="140" r="4" /><path d="M150 70v10M118 82l6 8M182 82l-6 8" /></g>,
    dim: <><path d="M76 238h148M76 232v12M224 232v12" /><text x="150" y="258">148 mm, no parts under 32 mm</text></>,
  },
  garden: {
    body: <g {...S}><path d="M150 40v120" /><path d="M150 160l-10 50h20z" /><rect x="118" y="40" width="64" height="44" rx="8" /><path d="M126 52h48l-6 22h-36z" /><path d="M118 98c-24 0-38-14-40-30 16 0 34 8 40 30zM182 116c24 0 38-14 40-30-16 0-34 8-40 30z" /><path d="M86 214c20-8 108-8 128 0" /></g>,
    dim: <><path d="M240 40v170M234 40h12M234 210h12" /><text x="264" y="125" transform="rotate(90 264 125)">IP65, 170 mm</text></>,
  },
  kitchen: {
    body: <g {...S}><rect x="64" y="128" width="172" height="62" rx="14" /><rect x="88" y="146" width="56" height="24" rx="4" /><path d="M100 158h10M118 158h16" /><circle cx="196" cy="158" r="10" /><path d="M112 128V96c0-18 16-28 38-28s38 10 38 28v32" /><path d="M126 68l-6-20M174 68l6-20" /></g>,
    dim: <><path d="M64 214h172M64 208v12M236 208v12" /><text x="150" y="234">0.1 g to 3 kg</text></>,
  },
  outdoors: {
    body: <g {...S}><rect x="104" y="58" width="92" height="140" rx="40" /><rect x="120" y="80" width="60" height="70" rx="26" /><path d="M134 115h32M150 99v32" /><path d="M150 198v20M132 218h36" /><circle cx="150" cy="176" r="6" /></g>,
    dim: <><path d="M212 58v140M206 58h12M206 198h12" /><text x="236" y="128" transform="rotate(90 236 128)">42 g, IPX6</text></>,
  },
  wearables: {
    body: <g {...S}><ellipse cx="150" cy="134" rx="78" ry="78" /><ellipse cx="150" cy="134" rx="58" ry="58" /><rect x="128" y="50" width="44" height="26" rx="8" /><path d="M140 63h20" /><path d="M92 134c0-10 4-20 10-26" /></g>,
    dim: <><path d="M72 236h156M72 230v12M228 230v12" /><text x="150" y="256">Ø 20 mm, 4 g</text></>,
  },
};

export function Drawing({ kind, className }: { kind: string; className?: string }) {
  const s = SHAPES[kind] ?? SHAPES.desk;
  return (
    <svg viewBox="0 0 300 270" className={`drw ${className ?? ""}`} aria-hidden="true">
      {s.body}
      <g stroke="var(--signal)" strokeWidth="1.2" fill="none">{s.dim}</g>
    </svg>
  );
}
