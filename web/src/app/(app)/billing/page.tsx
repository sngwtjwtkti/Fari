import { getMe } from "@/components/app/AppShell";
import { PayButton, ExtraDesigns } from "@/components/app/Pay";
import { PLANS } from "@/lib/content/plans";

export const metadata = { title: "Plan & billing" };

export default async function Billing({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const me = (await getMe())!;
  const { paid } = await searchParams;
  const left = Math.max(0, me.allowance - me.used);
  const renews = me.periodEnd ? new Date(me.periodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric" }) : null;
  const label = me.plan[0].toUpperCase() + me.plan.slice(1);
  return (
    <main>
      <div className="ap-head"><div><h1 className="display">Plan &amp; billing</h1><p>Concepts are always free. Plans add full, tested designs every month.</p></div></div>
      {paid === "plan" && <p className="ap-banner">You&apos;re on a paid plan now. It can take a few seconds to show here.</p>}
      {paid === "extra" && <p className="ap-banner">Extra designs added to your account.</p>}
      <div className="bgrid">
        <section className="bnow">
          <small>Your plan</small>
          <h2>{label}</h2>
          {me.plan === "free"
            ? <p>Unlimited concepts and price ranges. Pick a plan to get full, tested designs.</p>
            : <><div className="side-meter" aria-hidden="true"><i style={{ width: `${Math.min(100, (me.used / Math.max(1, me.allowance)) * 100)}%` }} /></div>
              <p><b className="num">{me.used}</b> of {me.allowance} designs used this month{renews ? `. Renews ${renews}` : ""}.</p></>}
          {me.extra > 0 && <p style={{ marginTop: 8 }}>Plus <b>{me.extra}</b> extra {me.extra === 1 ? "design" : "designs"} that never expire.</p>}
          {me.plan !== "free" && <PayButton endpoint="/api/billing/portal" className="btn">Manage billing and invoices</PayButton>}
        </section>
        <section className="ap-card bextra">
          <h3>Need more designs?</h3>
          <p>Extra designs are $15 each, on any plan, and they don&apos;t expire.{me.plan !== "free" ? ` You have ${left + me.extra} left right now.` : ""}</p>
          <ExtraDesigns />
        </section>
      </div>
      <div className="things-h"><h2>{me.plan === "free" ? "Choose a plan" : "Change plan"}</h2></div>
      <div className="bplans">
        {PLANS.filter((p) => p.id !== "free").map((p) => (
          <article key={p.id} className={`bplan${me.plan === p.id ? " cur" : ""}`}>
            <h3>{p.name}</h3>
            <span className="display num">${p.price}<small>/month</small></span>
            <small>{p.designs}</small>
            <ul>{p.features.slice(1, 5).map((f) => <li key={f}>{f}</li>)}</ul>
            {me.plan === p.id ? <span className="chip chip-ready" style={{ alignSelf: "flex-start" }}><i />Current plan</span>
              : me.plan === "free" ? <PayButton endpoint="/api/billing/checkout" body={{ plan: p.id }}>Choose {p.name}</PayButton>
              : <PayButton endpoint="/api/billing/portal" className="btn btn-ink">Switch to {p.name}</PayButton>}
          </article>
        ))}
      </div>
    </main>
  );
}
