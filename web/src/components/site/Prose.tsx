import Link from "next/link";
import { Fragment } from "react";

// Renders the small markdown subset used by Fari's own pages: ## headings, paragraphs, - lists, | tables |, **bold**, *italic*, [links](/x).
function inline(text: string, key = 0): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0; let m: RegExpExecArray | null; let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("**")) out.push(<strong key={`${key}-${i++}`}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("*")) out.push(<em key={`${key}-${i++}`}>{t.slice(1, -1)}</em>);
    else {
      const [, label, href] = t.match(/\[([^\]]+)\]\(([^)]+)\)/)!;
      out.push(href.startsWith("/") ? <Link key={`${key}-${i++}`} href={href}>{label}</Link> : <a key={`${key}-${i++}`} href={href} rel="noopener noreferrer" target="_blank">{label}</a>);
    }
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export function headings(md: string) {
  return md.split("\n").filter((l) => l.startsWith("## ")).map((l) => ({ text: l.slice(3), id: slugify(l.slice(3)) }));
}

export function Prose({ md, className = "prose" }: { md: string; className?: string }) {
  const blocks = md.trim().split(/\n\s*\n/);
  return (
    <div className={className}>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (b.startsWith("## ")) return <h2 key={i} id={slugify(b.slice(3))}>{b.slice(3)}</h2>;
        if (b.startsWith("### ")) return <h3 key={i}>{b.slice(4)}</h3>;
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.slice(2), j)}</li>)}</ul>;
        if (lines.every((l) => l.startsWith("|"))) {
          const rows = lines.filter((l) => !/^\|\s*-/.test(l)).map((l) => l.split("|").slice(1, -1).map((c) => c.trim()));
          return (
            <div key={i} className="table-wrap"><table>
              <thead><tr>{rows[0].map((c, j) => <th key={j}>{c}</th>)}</tr></thead>
              <tbody>{rows.slice(1).map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c, k)}</td>)}</tr>)}</tbody>
            </table></div>
          );
        }
        return <p key={i}>{lines.map((l, j) => <Fragment key={j}>{j > 0 && " "}{inline(l, j)}</Fragment>)}</p>;
      })}
    </div>
  );
}
