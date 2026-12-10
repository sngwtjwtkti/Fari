import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { LEGAL, } from "@/lib/content/legal";
import { fmtDate } from "@/lib/content/blog";

export const metadata = { title: "Legal", description: "Fari's terms, privacy policy and other policies." };

export default function Legal() {
  return (
    <main>
      <PageHero title="Legal" lede="The rules for using Fari, written to be read. Questions? Contact us and choose Legal." />
      <section className="sec-tight">
        <div className="wrap legal-list">
          {LEGAL.map((d) => (
            <Link key={d.slug} href={`/legal/${d.slug}`} className="legal-card">
              <h2 className="display-n">{d.title}</h2><p>{d.short}</p><span>Updated {fmtDate(d.updated)}</span>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
