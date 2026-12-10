"use client";
import { useMemo, useState } from "react";
import { HELP } from "@/lib/content/help";
import { Faq } from "@/components/site/blocks";

export function HelpSearch() {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const t = q.trim().toLowerCase();
    return HELP.map((g) => ({ ...g, items: g.items.filter((x) => !t || (x.q + " " + x.a).toLowerCase().includes(t)) })).filter((g) => g.items.length);
  }, [q]);
  return (
    <div className="help">
      <label className="help-search"><span className="sr-only">Search the help center</span>
        <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.5" /></svg>
        <input type="search" placeholder="Search, for example: shipping, files, cancel" value={q} onChange={(e) => setQ(e.target.value)} />
      </label>
      {!q && <nav className="help-cats" aria-label="Topics">{HELP.map((g) => <a key={g.slug} href={`#${g.slug}`}><strong>{g.name}</strong><span>{g.items.length} answers</span></a>)}</nav>}
      {groups.length === 0 && <p className="exg-empty">Nothing matches &ldquo;{q}&rdquo;. Try another word, or contact support below.</p>}
      {groups.map((g) => (
        <section key={g.slug} id={g.slug} className="help-group">
          <h2 className="display-n">{g.name}</h2>
          <Faq items={g.items} open={q ? g.items.length : 0} />
        </section>
      ))}
    </div>
  );
}
