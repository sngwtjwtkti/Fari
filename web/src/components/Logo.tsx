// The Fari mark: one cobalt ribbon folded twice into an F. The darker triangles are the backs of the folds.
export function Mark({ size = 28, className = "", tone = "color" }: { size?: number; className?: string; tone?: "color" | "white" }) {
  const [a, b, c] = tone === "white" ? ["#ffffff", "#c9cfff", "#8f9bff"] : ["#2b3fe6", "#5a6cff", "#1a2aa6"];
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M6 3h7v26H6z" fill={a} />
      <path d="M13 3h14l-4.5 7.5H13z" fill={b} />
      <path d="M13 3v7.5L6 3z" fill={c} />
      <path d="M13 13.5h10l-3.6 6H13z" fill={b} />
      <path d="M13 13.5v6l-5-6z" fill={c} />
    </svg>
  );
}

export function Logo({ size = 28, tone = "ink", mark = "color" }: { size?: number; tone?: "ink" | "light"; mark?: "color" | "white" }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={size} tone={mark} />
      <span className="display" style={{ fontSize: size * 0.82, letterSpacing: "-0.03em", lineHeight: 1, color: tone === "light" ? "#fff" : "var(--ink)" }}>fari</span>
    </span>
  );
}
