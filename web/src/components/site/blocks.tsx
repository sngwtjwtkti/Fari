import Link from "next/link";
import { StartButton } from "./StartButton";
import { Drawing } from "./Drawing";
import { fmtDate, type Post } from "@/lib/content/blog";
import type { QA } from "@/lib/content/help";

const TONES = ["lab", "cobalt", "paper"];

export function PostCard({ post, i = 0 }: { post: Post; i?: number }) {
  return (
    <Link href={`/blog/${post.slug}`} className="post">
      <div className="post-art" data-tone={TONES[i % 3]}><Drawing kind={post.art} /></div>
      <div className="post-body">
        <div className="post-meta"><span className="post-tag">{post.tag}</span><time dateTime={post.date}>{fmtDate(post.date)}</time></div>
        <h3>{post.title}</h3>
        <p>{post.dek}</p>
      </div>
    </Link>
  );
}

export function Faq({ items, open = 0 }: { items: QA[]; open?: number }) {
  return (
    <div className="faq">
      {items.map((x, i) => (
        <details key={x.q} open={i < open}>
          <summary>{x.q}<i aria-hidden="true" /></summary>
          <p>{x.a}</p>
        </details>
      ))}
    </div>
  );
}

export function Band({ title, text, href = "/signup", label = "Start making" }: { title: React.ReactNode; text?: string; href?: string; label?: string }) {
  return (
    <section className="band">
      <div className="band-in wrap">
        <div>
          <h2 className="display">{title}</h2>
          {text && <p>{text}</p>}
        </div>
        {href === "/signup" ? <StartButton className="btn band-btn">{label}</StartButton> : <Link href={href} className="btn band-btn">{label}</Link>}
      </div>
    </section>
  );
}

export function PageHero({ title, lede, crumbs, children }: { title: React.ReactNode; lede?: React.ReactNode; crumbs?: [string, string][]; children?: React.ReactNode }) {
  return (
    <section className="phero">
      <div className="wrap">
        {crumbs && (
          <nav className="crumbs" aria-label="Breadcrumb">
            {crumbs.map(([l, h], i) => <span key={h}>{i > 0 && <span aria-hidden="true">/ </span>}<Link href={h}>{l}</Link></span>)}
          </nav>
        )}
        <h1 className="display">{title}</h1>
        {lede && <p className="phero-lede">{lede}</p>}
        {children}
      </div>
    </section>
  );
}
