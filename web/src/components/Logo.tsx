// The Fari mark: one cobalt ribbon folded twice into an F. The darker triangles are the backs of the folds.
export function Mark({ size = 28, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d="M6 3h7v26H6z" fill="#2b3fe6" />
      <path d="M13 3h14l-4.5 7.5H13z" fill="#5a6cff" />
      <path d="M13 3v7.5L6 3z" fill="#1a2aa6" />
      <path d="M13 13.5h10l-3.6 6H13z" fill="#5a6cff" />
      <path d="M13 13.5v6l-5-6z" fill="#1a2aa6" />
    </svg>
  );
}

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={size} />
      <span className="display" style={{ fontSize: size * 0.86, fontWeight: 650, letterSpacing: "-0.04em", lineHeight: 1 }}>fari</span>
    </span>
  );
}
