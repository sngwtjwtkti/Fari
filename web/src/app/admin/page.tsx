"use client";
import { useAdmin, must, usd } from "@/components/admin/useAdmin";

type O = Record<string, number> & { plans: Record<string, number>; stages: Record<string, number>; signups_by_day: { d: string; n: number }[] | null; projects_by_day: { d: string; n: number }[] | null };

function Bars({ title, rows }: { title: string; rows: { d: string; n: number }[] | null }) {
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return { d, n: rows?.find((r) => r.d === d)?.n ?? 0 }; });
  const max = Math.max(1, ...days.map((x) => x.n));
  return (
    <section className="adm-card">
      <h3>{title} <small>last 30 days, {days.reduce((a, b) => a + b.n, 0)} total</small></h3>
      <div className="adm-bars">{days.map((x) => <i key={x.d} title={`${x.d}: ${x.n}`} style={{ height: `${(x.n / max) * 100}%` }} />)}</div>
    </section>
  );
}

export default function Overview() {
  const { data: o, error } = useAdmin<O>(async (sb) => must(await sb.rpc("admin_overview")));
  if (error) return <p className="adm-err">{error}</p>;
  if (!o) return <p className="adm-muted">Loading…</p>;
  const stat = (label: string, value: string | number, sub?: string) => <div className="adm-stat"><span>{label}</span><strong>{value}</strong>{sub && <small>{sub}</small>}</div>;
  return (
    <>
      <h1>Overview</h1>
      <div className="adm-stats">
        {stat("Users", o.users, `+${o.users_7d} this week`)}
        {stat("Paying", o.paying, `${usd(o.mrr_cents)} a month`)}
        {stat("Projects", o.projects, `+${o.projects_7d} this week`)}
        {stat("Full designs used", o.designs_used)}
        {stat("Engine jobs open", o.jobs_open, `${o.jobs_failed_7d} failed this week`)}
        {stat("Orders paid", o.orders_paid, `${usd(o.revenue_cents)} revenue`)}
        {stat("Orders to make", o.orders_open)}
        {stat("Inbox this week", o.inbox, `${o.newsletter} on the newsletter`)}
      </div>
      <div className="adm-two">
        <Bars title="Signups" rows={o.signups_by_day} />
        <Bars title="New projects" rows={o.projects_by_day} />
      </div>
      <div className="adm-two">
        <section className="adm-card"><h3>Plans</h3>{Object.entries(o.plans ?? {}).map(([k, v]) => <p key={k} className="adm-kv"><span>{k}</span><b>{v}</b></p>)}</section>
        <section className="adm-card"><h3>Project stages</h3>{Object.entries(o.stages ?? {}).map(([k, v]) => <p key={k} className="adm-kv"><span>{k}</span><b>{v}</b></p>)}</section>
      </div>
    </>
  );
}
