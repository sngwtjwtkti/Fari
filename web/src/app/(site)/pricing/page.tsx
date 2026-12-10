import Link from "next/link";
import { Band, Faq, PageHero } from "@/components/site/blocks";
import { COMPARE, EXTRA_DESIGN, PLANS } from "@/lib/content/plans";
import { HELP } from "@/lib/content/help";

export const metadata = { title: "Pricing", description: "Explore ideas free. Plans with full, tested designs from $29 a month. Making is priced per order, shown before you pay." };

const Tick = ({ v }: { v: string | boolean }) => typeof v === "string" ? <>{v}</> : v
  ? <svg width="18" height="18" viewBox="0 0 18 18" aria-label="Included"><circle cx="9" cy="9" r="9" fill="var(--proof)" /><path d="m5 9.2 2.6 2.6L13 6.4" stroke="#fff" strokeWidth="2" fill="none" /></svg>
  : <span className="dash" aria-label="Not included">–</span>;

export default function Pricing() {
  return (
    <main>
      <PageHero title={<>Free to dream.{" "}<br />Cheap to prove.</>} lede="Explore as many ideas as you like for free. Pay for full, tested designs when you want them, and for making only when you order." />

      <section className="sec-tight price-sec">
        <div className="wrap">
          <div className="plans">
            {PLANS.map((p) => (
              <article key={p.id} className={`plan${p.featured ? " plan-hot" : ""}`}>
                {p.featured && <span className="plan-flag">Most people start here</span>}
                <h2>{p.name}</h2>
                <p className="plan-price"><span className="display num">${p.price}</span>{p.price ? "/month" : " forever"}</p>
                <p className="plan-designs">{p.designs}</p>
                <p className="plan-pitch">{p.pitch}</p>
                <Link href={p.id === "free" ? "/signup" : `/signup?plan=${p.id}`} className={`btn ${p.featured ? "btn-cobalt" : "btn-ink"}`}>{p.cta}</Link>
                <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              </article>
            ))}
          </div>
          <p className="plans-note">Need more one month? Extra designs are ${EXTRA_DESIGN} each on any paid plan. Prices in US dollars; taxes may apply. Card payments for paid plans are opening soon. Everything on the Free plan works today.</p>
        </div>
      </section>

      <section className="sec sec-white">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display sec-title">Making is priced{" "}<br />per order.</h2>
            <p>Plans cover designing. When you order your thing made, you pay for that order only, and you see the price first.</p>
          </div>
          <div className="making">
            {[["Parts", "Every bought part, at the supplier's price on the day you order."], ["Custom pieces", "Printed, moulded or machined, priced for the quantity you order."], ["Assembly and testing", "Put together and checked before it ships."], ["Shipping", "To your door, with tracking. Duties shown where we can."]].map(([t, d]) => (
              <div key={t} className="making-row"><strong>{t}</strong><span>{d}</span></div>
            ))}
            <div className="making-total"><strong>One total, shown before you pay</strong><span>Sunseeker&apos;s parts came to <b className="num">$231.84</b> for a single unit.</span></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2 className="display sec-title" style={{ marginBottom: 40 }}>Compare plans</h2>
          <div className="compare-wrap">
            <table className="compare">
              <thead><tr><th scope="col"><span className="sr-only">Feature</span></th>{PLANS.map((p) => <th key={p.id} scope="col">{p.name}<span className="num">${p.price}</span></th>)}</tr></thead>
              <tbody>{COMPARE.map((r) => <tr key={r.row}><th scope="row">{r.row}</th>{r.values.map((v, i) => <td key={i}><Tick v={v} /></td>)}</tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="sec sec-dark">
        <div className="wrap faq-grid">
          <h2 className="display sec-title">Billing{" "}<br />questions.</h2>
          <Faq items={[...HELP.find((g) => g.slug === "billing")!.items, HELP[2].items[0], HELP[4].items[0]]} open={1} />
        </div>
      </section>

      <Band title={<>Start free.</>} text="No card needed. Describe an idea and see what Fari would make." />
    </main>
  );
}
