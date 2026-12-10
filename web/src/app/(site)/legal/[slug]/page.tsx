import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/site/blocks";
import { Prose, headings } from "@/components/site/Prose";
import { LEGAL, legalBySlug } from "@/lib/content/legal";
import { fmtDate } from "@/lib/content/blog";

export function generateStaticParams() { return LEGAL.map((d) => ({ slug: d.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const d = legalBySlug((await params).slug);
  return d ? { title: d.title, description: d.short } : {};
}

export default async function LegalDoc({ params }: { params: Promise<{ slug: string }> }) {
  const doc = legalBySlug((await params).slug);
  if (!doc) notFound();
  const toc = headings(doc.body);
  return (
    <main>
      <PageHero title={doc.title} lede={doc.short} crumbs={[["Legal", "/legal"]]}>
        <p className="phero-meta">Last updated {fmtDate(doc.updated)}</p>
      </PageHero>
      <div className="wrap doc">
        <nav className="toc" aria-label="On this page">
          <p>On this page</p>
          {toc.map((h) => <a key={h.id} href={`#${h.id}`}>{h.text}</a>)}
          <p style={{ marginTop: 24 }}>Other policies</p>
          {LEGAL.filter((d) => d.slug !== doc.slug).map((d) => <Link key={d.slug} href={`/legal/${d.slug}`}>{d.title}</Link>)}
        </nav>
        <Prose md={doc.body} />
      </div>
    </main>
  );
}
