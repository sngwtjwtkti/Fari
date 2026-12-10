// Friendly object illustrations for each kind of thing, drawn in code. Each one has a small idle motion (see .obj in clips.css).
const OBJ: Record<string, React.ReactNode> = {
  pets: <g>
    <ellipse cx="150" cy="226" rx="96" ry="12" fill="#17132e" opacity=".08" />
    <rect x="60" y="150" width="180" height="72" rx="34" fill="#fff" />
    <rect x="60" y="196" width="180" height="10" fill="#3ddc97" />
    <ellipse cx="108" cy="152" rx="34" ry="11" fill="#2b2160" /><ellipse cx="192" cy="152" rx="34" ry="11" fill="#2b2160" />
    <g className="obj-lid"><rect x="72" y="136" width="70" height="12" rx="6" fill="#3ddc97" /></g>
    <rect x="158" y="140" width="70" height="12" rx="6" fill="#3ddc97" />
    <circle cx="150" cy="180" r="11" fill="#17132e" /><circle className="obj-blink" cx="150" cy="180" r="5" fill="#3ddc97" />
    <g className="obj-bob"><circle cx="100" cy="120" r="6" fill="#c9773c" /><circle cx="114" cy="112" r="5" fill="#c9773c" /></g>
  </g>,
  home: <g>
    <ellipse cx="150" cy="228" rx="70" ry="10" fill="#17132e" opacity=".08" />
    <rect x="80" y="60" width="140" height="160" rx="44" fill="#fff" />
    <circle cx="150" cy="130" r="48" fill="#7fcbff" />
    <g className="obj-spin" style={{ transformOrigin: "150px 130px" }}><circle cx="150" cy="96" r="7" fill="#ffd23f" /></g>
    <path d="M128 140a18 18 0 0 1 22-26a22 22 0 0 1 30 18a12 12 0 0 1-4 24h-44a12 12 0 0 1-4-16z" fill="#fff" />
    <rect x="118" y="194" width="64" height="8" rx="4" fill="#e8e3f6" />
  </g>,
  desk: <g>
    <ellipse cx="150" cy="230" rx="80" ry="10" fill="#17132e" opacity=".08" />
    <rect x="70" y="56" width="160" height="124" rx="24" fill="#fff" />
    <circle className="obj-pulse" cx="150" cy="110" r="28" fill="#ff5c8a" style={{ transformOrigin: "150px 110px" }} />
    <rect x="138" y="106" width="24" height="8" rx="4" fill="#fff" />
    <rect x="104" y="152" width="92" height="10" rx="5" fill="#e8e3f6" />
    <path d="M126 180l-12 44M174 180l12 44" stroke="#b9a7ff" strokeWidth="10" strokeLinecap="round" />
  </g>,
  kids: <g>
    <ellipse cx="150" cy="232" rx="74" ry="10" fill="#17132e" opacity=".08" />
    <circle className="obj-pulse" cx="150" cy="130" r="96" fill="#ffd23f" opacity=".35" style={{ transformOrigin: "150px 130px" }} />
    <path d="M150 54c40 0 64 34 64 72 0 28-18 44-64 44s-64-16-64-44c0-38 24-72 64-72z" fill="#fff4c7" />
    <path d="M124 128c6 8 18 12 26 12s20-4 26-12" stroke="#ff9f43" strokeWidth="5" fill="none" strokeLinecap="round" />
    <circle cx="128" cy="108" r="5" fill="#17132e" /><circle cx="172" cy="108" r="5" fill="#17132e" />
    <rect x="94" y="170" width="112" height="48" rx="20" fill="#ff8fc7" />
  </g>,
  garden: <g>
    <ellipse cx="150" cy="234" rx="70" ry="10" fill="#17132e" opacity=".08" />
    <path d="M100 160h100l-12 70h-76z" fill="#ff9f43" />
    <rect x="94" y="150" width="112" height="16" rx="8" fill="#f08a2d" />
    <g className="obj-sway" style={{ transformOrigin: "150px 152px" }}>
      <path d="M150 152c-4-40 4-70 0-100" stroke="#22b97c" strokeWidth="6" fill="none" />
      <path d="M150 110c-30-10-44-34-40-50 22 2 40 22 40 50zM150 90c28-10 40-32 36-48-20 2-36 20-36 48z" fill="#3ddc97" />
      <circle cx="132" cy="128" r="11" fill="#ff5c8a" /><circle cx="168" cy="118" r="9" fill="#ff5c8a" />
    </g>
    <rect x="196" y="98" width="10" height="72" rx="5" fill="#fff" />
    <rect x="182" y="84" width="38" height="20" rx="5" fill="#3d4bff" />
    <path d="M186 90h30M186 96h30" stroke="#7fcbff" strokeWidth="2" />
  </g>,
  kitchen: <g>
    <ellipse cx="150" cy="228" rx="90" ry="10" fill="#17132e" opacity=".08" />
    <rect x="62" y="170" width="176" height="52" rx="18" fill="#fff" />
    <rect x="80" y="186" width="58" height="22" rx="6" fill="#17132e" />
    <text x="109" y="203" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ffd23f" fontFamily="var(--font-display)">250g</text>
    <circle cx="206" cy="196" r="10" fill="#3ddc97" />
    <path d="M112 170V112c0-22 16-32 38-32s38 10 38 32v58z" fill="#e1f2ff" />
    <path d="M114 170v-36h72v36z" fill="#8a4b2a" />
    <g className="obj-drip"><path d="M150 40c4 6 6 9 6 12a6 6 0 0 1-12 0c0-3 2-6 6-12z" fill="#8a4b2a" /></g>
  </g>,
  outdoors: <g>
    <ellipse cx="150" cy="234" rx="56" ry="10" fill="#17132e" opacity=".08" />
    <circle className="obj-pulse" cx="150" cy="128" r="70" fill="#ff4d6d" opacity=".25" style={{ transformOrigin: "150px 128px" }} />
    <rect x="112" y="56" width="76" height="150" rx="38" fill="#fff" />
    <rect className="obj-blink" x="126" y="72" width="48" height="104" rx="24" fill="#ff4d6d" />
    <rect x="136" y="84" width="8" height="40" rx="4" fill="#fff" opacity=".6" />
    <rect x="140" y="206" width="20" height="24" rx="6" fill="#17132e" />
  </g>,
  wearables: <g>
    <ellipse cx="150" cy="232" rx="80" ry="10" fill="#17132e" opacity=".08" />
    <circle cx="150" cy="140" r="82" fill="none" stroke="#b9a7ff" strokeWidth="26" />
    <circle cx="150" cy="140" r="82" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeDasharray="4 14" />
    <rect x="118" y="38" width="64" height="40" rx="14" fill="#3d4bff" />
    <g className="obj-buzz" style={{ transformOrigin: "150px 58px" }}><circle cx="150" cy="58" r="9" fill="#ffd23f" /></g>
    <path d="M102 50c-8 4-12 10-14 18M198 50c8 4 12 10 14 18" className="obj-blink" stroke="#ffd23f" strokeWidth="5" fill="none" strokeLinecap="round" />
  </g>,
};

export const TINT: Record<string, string> = {
  pets: "var(--mint-w)", home: "var(--sky-w)", desk: "var(--pink-w)", kids: "var(--sun-w)",
  garden: "#e3f8d6", kitchen: "var(--orange-w)", outdoors: "var(--lilac-w)", wearables: "#e6e8ff",
};

export function Drawing({ kind, className }: { kind: string; className?: string }) {
  return (
    <svg viewBox="0 0 300 270" className={`drw obj ${className ?? ""}`} aria-hidden="true">{OBJ[kind] ?? OBJ.desk}</svg>
  );
}
