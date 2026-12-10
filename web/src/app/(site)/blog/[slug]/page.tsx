import Link from "next/link";
import { notFound } from "next/navigation";
import { Band, PostCard } from "@/components/site/blocks";
import { Drawing } from "@/components/site/Drawing";
import { Prose } from "@/components/site/Prose";
import { POSTS, fmtDate, postBySlug } from "@/lib/content/blog";

export function generateStaticParams() { return POSTS.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = postBySlug((await params).slug);
  return p ? { title: p.title, description: p.dek } : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = postBySlug((await params).slug);
  if (!post) notFound();
  const words = post.body.split(/\s+/).length;
  const more = POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
  return (
    <main>
      <article>
        <header className="phero post-hero">
          <div className="wrap post-hero-in">
            <div>
              <nav className="crumbs" aria-label="Breadcrumb"><Link href="/blog">Blog</Link><span aria-hidden="true">/</span><span>{post.tag}</span></nav>
              <h1 className="display">{post.title}</h1>
              <p className="phero-lede">{post.dek}</p>
              <p className="phero-meta"><time dateTime={post.date}>{fmtDate(post.date)}</time><span>{Math.max(2, Math.round(words / 230))} minute read</span><span>The Fari team</span></p>
            </div>
            <Drawing kind={post.art} className="post-hero-drw" />
          </div>
        </header>
        <div className="wrap post-body-wrap"><Prose md={post.body} /></div>
      </article>
      <section className="sec-tight sec-white">
        <div className="wrap">
          <h2 className="display-n more-title">Keep reading</h2>
          <div className="posts">{more.map((p, i) => <PostCard key={p.slug} post={p} i={i} />)}</div>
        </div>
      </section>
      <Band title={<>Make something{" "}<br />worth proving.</>} />
    </main>
  );
}
