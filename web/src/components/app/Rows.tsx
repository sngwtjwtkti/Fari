import Link from "next/link";

const ICONS = {
  person: <><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>,
  card: <><rect x="3" y="5.5" width="18" height="13" rx="3" /><path d="M3 10h18M7 15h4" /></>,
  gauge: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12" /></>,
  box: <><path d="M3.8 7.6 12 3.5l8.2 4.1v8.8L12 20.5l-8.2-4.1z" /><path d="M3.8 7.6 12 11.7l8.2-4.1M12 11.7v8.8" /></>,
  help: <><circle cx="12" cy="12" r="8.5" /><path d="M9.6 9.6a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.8h.01" /></>,
  chat: <><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 3.5V16h0A2.5 2.5 0 0 1 4 13.5z" /></>,
  shield: <><path d="M12 3.5 19 6v5.5c0 4.2-3 7.6-7 9-4-1.4-7-4.8-7-9V6z" /><rect x="9.5" y="10.5" width="5" height="4" rx="1" /><path d="M10.5 10.5V9.4a1.5 1.5 0 0 1 3 0v1.1" /></>,
  doc: <><path d="M7 3.5h7l4 4v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" /><path d="M14 3.5v4h4M9 12.5h6M9 16h6" /></>,
  key: <><circle cx="8" cy="15" r="4" /><path d="m11 12 8.5-8.5M16 7l2.5 2.5M14 9l2 2" /></>,
  out: <><path d="M14 4.5h3.5a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5H14" /><path d="M10 8 6 12l4 4M6 12h9" /></>,
  bin: <><path d="M5 7h14M9.5 7V5h5v2M7 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 7" /></>,
};
export type IconName = keyof typeof ICONS;
export const Icon = ({ name }: { name: IconName }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>
);
const Chev = () => <svg className="row-chev" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3.5 4.5 4.5L6 12.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// A settings row, the way phone settings look: icon, label, value, chevron.
export function Row({ href, icon, label, value, danger }: { href: string; icon: IconName; label: string; value?: React.ReactNode; danger?: boolean }) {
  const ext = href.startsWith("/legal") || href.startsWith("/help") || href.startsWith("/contact");
  return (
    <Link href={href} className={`row${danger ? " danger" : ""}`} prefetch={!ext}>
      <span className="row-icon"><Icon name={icon} /></span>
      <span className="row-label">{label}</span>
      {value != null && <span className="row-value">{value}</span>}
      <Chev />
    </Link>
  );
}
export const Group = ({ children, title }: { children: React.ReactNode; title?: string }) => (
  <section className="group">{title && <h2 className="group-title">{title}</h2>}<div className="group-rows">{children}</div></section>
);
export function SubHead({ title, back = "/profile", backLabel = "Profile" }: { title: string; back?: string; backLabel?: string }) {
  return (
    <header className="subhead">
      <Link href={back} className="subhead-back" aria-label={`Back to ${backLabel}`}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        <span>{backLabel}</span>
      </Link>
      <h1>{title}</h1>
    </header>
  );
}
export const Ring = ({ n, pct }: { n: number; pct: number }) => (
  <span className="ring" style={{ ["--p" as string]: `${pct}%` }}><b className="num">{n}</b></span>
);
