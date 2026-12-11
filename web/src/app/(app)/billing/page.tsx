import { getMe, designsLeft } from "@/components/app/AppShell";
import { PayButton, ExtraDesigns } from "@/components/app/Pay";
import { PLANS } from "@/lib/content/plans";

export const metadata = { title: "Plan" };

export default async function Billing({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const me = (await getMe())!;
  const { paid } = await searchParams;
  const left = designsLeft(me);
  const renews = me.periodEnd ? new Date(me.periodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" }) : null;
  const label = me.plan[0].toUpperCase() + me.plan.slice(1);
  const free = me.plan === "free";
  return (
    <main>
      <div className="ap-head"><div><h1 className="display">Plan</h1><p>Concepts are always free. A plan adds full, tested designs every month.</p></div></div>
      {paid === "plan" && <p className="ap-banner">You&apos;re on a paid plan now. It can take a few seconds to show here.</p>}
      {paid === "extra" && <p className="ap-banner">Extra designs added to your account.</p>}

      <section className="bnow sweep" style={{ ["--wall" as string]: "#efeaff", ["--floor" as string]: "#dcd2ff" }}>
        <div>
          <p className="bnow-k">{free ? "Free plan" : `${label} plan`}</p>
          <div className="bnow-big"><strong className="num">{left}</strong><span>full {left === 1 ? "design" : "designs"} left</span></div>
          {free && !me.extra
            ? <p>Describe as many things as you like and get a concept and price range for each. To get a full, tested design you can order, pick a plan below.</p>
            : <>
                {!free && <div className="bnow-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, (me.used / Math.max(1, me.allowance)) * 100)}%` }} /></div>}
                <p>{!free && <>{me.used} of {me.allowance} used this month{renews ? `, renews ${renews}` : ""}. </>}{me.extra > 0 && <>Includes {me.extra} extra {me.extra === 1 ? "design" : "designs"} that never expire.</>}</p>
              </>}
          {!free && <div className="bnow-acts"><PayButton endpoint="/api/billing/portal" className="btn">Invoices and payment method</PayButton></div>}
        </div>
        <div className="bextra">
          <h3>Extra designs</h3>
          <p>$15 each, on any plan. They never expire.</p>
          <ExtraDesigns />
        </div>
      </section>

      <h2 className="bplans-h">{free ? "Pick a plan" : "Change plan"}</h2>
      <div className="bplans">
        {PLANS.filter((p) => p.id !== "free").map((p) => (
          <article key={p.id} className={`bplan${me.plan === p.id ? " cur" : ""}`}>
            <h3>{p.name}{me.plan === p.id && <span className="bplan-cur">Your plan</span>}</h3>
            <span className="bplan-price num">${p.price}<small>/month</small></span>
            <small>{p.designs}</small>
            <ul>{p.features.slice(1, 5).map((f) => <li key={f}>{f}</li>)}</ul>
            {me.plan === p.id ? <span className="bplan-note">You&apos;re on this plan.</span>
              : free ? <PayButton endpoint="/api/billing/checkout" body={{ plan: p.id }} className={`btn ${p.id === "maker" ? "btn-brand" : "btn-ink"}`}>Choose {p.name}</PayButton>
              : <PayButton endpoint="/api/billing/portal" className="btn btn-ink">Switch to {p.name}</PayButton>}
          </article>
        ))}
      </div>
    </main>
  );
}
