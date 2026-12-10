import Link from "next/link";
import { PageHero, PostCard } from "@/components/site/blocks";
import { Drawing } from "@/components/site/Drawing";
import { POSTS, fmtDate } from "@/lib/content/blog";
import { Newsletter } from "@/components/site/Newsletter";

export const metadata = { title: "Blog", description: "How things get designed, proven and made on Fari." };

export default function Blog() {
  const [lead, ...rest] = POSTS;
  return (
    <main>
      <PageHero title={<>From the{" "}<br />workbench.</>} lede="How things get designed, proven and made. Engineering explained without the jargon, and stories of things made on Fari." />
      <section className="sec-tight">
        <div className="wrap">
          <Link href={`/blog/${lead.slug}`} className="lead">
            <div className="lead-art"><Drawing kind={lead.art} /></div>
            <div className="lead-copy">
              <div className="post-meta"><span className="post-tag">{lead.tag}</span><time dateTime={lead.date}>{fmtDate(lead.date)}</time></div>
              <h2 className="display">{lead.title}</h2>
              <p>{lead.dek}</p>
              <span className="btn btn-ink">Read the post</span>
            </div>
          </Link>
          <div className="posts blog-grid">{rest.map((p, i) => <PostCard key={p.slug} post={p} i={i + 1} />)}</div>
          <div className="blog-news"><Newsletter source="blog" /></div>
        </div>
      </section>
    </main>
  );
}
