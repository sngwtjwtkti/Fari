import Link from "next/link";
import { Logo } from "@/components/Logo";
import "./auth.css";

const POINTS = [
  ["Designed", "CAD, circuit and firmware, from parts you can buy"],
  ["Proven", "Every design tested in simulation before you pay"],
  ["Made", "Made by manufacturing partners and shipped to you"],
];

export function AuthShell({ side, lede, children }: { side: React.ReactNode; lede: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="auth">
      <aside className="auth-side">
        <Link href="/" aria-label="Fari home" className="auth-logo"><Logo size={26} tone="light" /></Link>
        <div>
          <h2 className="display auth-big">{side}</h2>
          <p className="auth-lede">{lede}</p>
        </div>
        <ol className="auth-points">
          {POINTS.map(([t, d]) => <li key={t}><strong>{t}</strong><span>{d}</span></li>)}
        </ol>
        <svg className="auth-drawing" viewBox="0 0 400 300" aria-hidden="true">
          <g fill="none" stroke="currentColor" strokeWidth="1.2">
            <ellipse cx="200" cy="210" rx="120" ry="34" /><path d="M80 210v-40M320 210v-40" /><ellipse cx="200" cy="170" rx="120" ry="34" />
            <ellipse cx="200" cy="120" rx="80" ry="22" /><path d="M120 120l14 50M280 120l-14 50" /><ellipse cx="200" cy="72" rx="58" ry="16" />
            <path d="M142 72l-22 48M258 72l22 48" />
          </g>
          <g stroke="#ffd34a" strokeWidth="1" fill="none"><path d="M80 262h240M80 256v12M320 256v12" /><circle cx="258" cy="72" r="3" fill="#ffd34a" /><path d="M258 72l60-40h40" /></g>
          <text x="200" y="285" textAnchor="middle" fill="#ffd34a" fontSize="12" fontFamily="var(--font-plex)">Ø 180 mm</text>
          <text x="322" y="26" fill="#ffd34a" fontSize="12" fontFamily="var(--font-plex)">480 ml</text>
        </svg>
      </aside>
      <section className="auth-main">
        <div className="auth-card">{children}</div>
        <p className="auth-legal">By continuing you agree to the <Link href="/legal/terms">Terms</Link> and <Link href="/legal/privacy">Privacy Policy</Link>.</p>
      </section>
    </main>
  );
}

export function Field({ id, label, error, aside, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string; aside?: React.ReactNode }) {
  return (
    <div className="field">
      <div className="field-top"><label htmlFor={id}>{label}</label>{aside}</div>
      <input id={id} aria-invalid={!!error} aria-describedby={error ? `${id}-err` : undefined} {...rest} />
      {error && <p id={`${id}-err`} role="alert" className="field-err">{error}</p>}
    </div>
  );
}
