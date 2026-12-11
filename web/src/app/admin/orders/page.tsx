"use client";
import Link from "next/link";
import { useState } from "react";
import { useAdmin, must, fmt, usd, csv } from "@/components/admin/useAdmin";

type O = { id: string; project_id: string; title: string | null; status: string; amount_cents: number; qty: number; email: string | null; shipping: { name?: string; address?: Record<string, string> } | null; created_at: string; tracking?: string | null };
const STATUSES = ["paid", "in_production", "shipped", "delivered", "cancelled", "refunded"];

function OrderRow({ o, onSave }: { o: O; onSave: (status: string, tracking: string) => void }) {
  const [status, setStatus] = useState(o.status);
  const [tracking, setTracking] = useState(o.tracking ?? "");
  const a = o.shipping?.address ?? {};
  return (
    <tr>
      <td><Link href={`/make/${o.project_id}`}><b>{o.title ?? "Order"}</b></Link>{o.qty > 1 && ` × ${o.qty}`}<br /><small>{o.email}</small></td>
      <td><small>{o.shipping?.name}<br />{[a.line1, a.line2, a.city, a.postal_code, a.state, a.country].filter(Boolean).join(", ")}</small></td>
      <td className="num">{usd(o.amount_cents)}</td><td>{fmt(o.created_at)}</td>
      <td><select value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></td>
      <td><input value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Tracking number" /></td>
      <td className="adm-actions"><button onClick={() => onSave(status, tracking)} disabled={status === o.status && tracking === (o.tracking ?? "")}>Save</button></td>
    </tr>
  );
}

export default function Orders() {
  const { sb, data, error, act } = useAdmin(async (sb) => must<O[]>(await sb.from("orders").select("*").neq("status", "draft").order("created_at", { ascending: false }).limit(300)));
  return (
    <>
      <div className="adm-head"><h1>Orders <small>{data?.length ?? ""}</small></h1><button className="adm-btn ghost" onClick={() => csv("fari-orders", (data ?? []).map((o) => ({ ...o, shipping: JSON.stringify(o.shipping) })))}>Export CSV</button></div>
      <p className="adm-muted">Changing an order to being made, shipped or delivered also tells the customer in their project chat.</p>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>Order</th><th>Ship to</th><th>Paid</th><th>Placed</th><th>Status</th><th>Tracking</th><th /></tr></thead>
        <tbody>{data?.map((o) => <OrderRow key={o.id} o={o} onSave={(s, t) => act(sb.rpc("admin_update_order", { oid: o.id, new_status: s, new_tracking: t || null }))} />)}</tbody>
      </table></div>
      {data?.length === 0 && <p className="adm-muted">No orders yet.</p>}
    </>
  );
}
