"use client";
import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CATEGORIES } from "@/lib/content/ideas";
import { Drawing } from "@/components/site/Drawing";

export function ExploreGrid() {
  const params = useSearchParams();
  const router = useRouter();
  const [cat, setCat] = useState(params.get("c") || "all");
  const [q, setQ] = useState("");
  const list = useMemo(() => CATEGORIES.filter((c) => cat === "all" || c.slug === cat)
    .map((c) => ({ ...c, ideas: c.ideas.filter((t) => t.toLowerCase().includes(q.trim().toLowerCase())) }))
    .filter((c) => c.ideas.length), [cat, q]);
  const use = (t: string) => router.push(`/?idea=${encodeURIComponent(t)}#top`);

  return (
    <div className="exg">
      <div className="exg-bar">
        <div className="exg-chips" role="group" aria-label="Filter by category">
          {[{ slug: "all", name: "All" }, ...CATEGORIES].map((c) => (
            <button key={c.slug} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>
          ))}
        </div>
        <label className="exg-search"><span className="sr-only">Search ideas</span>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="m11 11 3.5 3.5" stroke="currentColor" strokeWidth="1.6" /></svg>
          <input type="search" placeholder="Search ideas" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>
      {list.length === 0 && <p className="exg-empty">No ideas match &ldquo;{q}&rdquo;. That might mean it&apos;s a new one. <button className="link-btn" onClick={() => use(q)}>Start it on Fari</button></p>}
      {list.map((c) => (
        <section key={c.slug} className="exg-cat" aria-labelledby={`cat-${c.slug}`}>
          <div className="exg-side">
            <div className="exg-art"><Drawing kind={c.slug} /></div>
            <h2 id={`cat-${c.slug}`} className="display-n">{c.name}</h2>
            <p>{c.blurb}</p>
          </div>
          <ul className="exg-ideas">
            {c.ideas.map((t) => (
              <li key={t}><button onClick={() => use(t)}><span>{t}</span><span className="exg-use">Use this idea</span></button></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
