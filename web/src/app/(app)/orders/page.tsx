import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { Drawing } from "@/components/site/Drawing";
import { LiveRefresh } from "@/components/app/LiveRefresh";

export const metadata = { title: "Orders" };
const STEPS = ["paid", "in_production", "shipped", "delivered"];
const LABEL: Record<string, string> = { draft: "Not paid", pending: "Waiting for payment", paid: "Paid, sourcing parts", in_production: "Being made", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const sb = await supabaseServer();
  const { data: orders } = await sb.from("orders").select("id,project_id,status,amount_cents,qty,created_at,title,shipping").in("status", ["paid", "in_production", "shipped", "delivered", "cancelled", "refunded"]).order("created_at", { ascending: false });
  const pids = [...new Set((orders ?? []).map((o) => o.project_id))];
  const { data: projects } = pids.length ? await sb.from("projects").select("id,cover_path").in("id", pids) : { data: [] };
  const covers = (projects ?? []).map((p) => p.cover_path).filter(Boolean) as string[];
  const { data: signed } = covers.length ? await sb.storage.from("project-files").createSignedUrls(covers, 3600) : { data: [] };
  const cover = Object.fromEntries((projects ?? []).map((p) => [p.id, (signed ?? []).find((s) => s.path === p.cover_path)?.signedUrl]));
  const { placed } = await searchParams;
  return (
    <main>
      <LiveRefresh table="orders" />
      <div className="ap-head"><div><h1 className="display">Orders</h1><p>Things being made for you, and where they are.</p></div></div>
      {placed && <p className="ap-banner">Order placed. Thank you! It shows up here as soon as the payment clears.</p>}
      {!orders?.length ? (
        <div className="ap-card ap-empty"><Drawing kind="pets" /><h2>No orders yet</h2><p>When a design passes every check, press Order in the project to have it made and shipped to you.</p><Link href="/make" className="btn btn-brand">Go to your things</Link></div>
      ) : (
        <div className="olist">
          {orders.map((o) => {
            const at = STEPS.indexOf(o.status);
            const city = (o.shipping as { address?: { city?: string; country?: string } } | null)?.address;
            return (
              <Link key={o.id} href={`/make/${o.project_id}`} className="orow">
                <span className="orow-art">{cover[o.project_id]
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={cover[o.project_id]} alt="" /> : <Drawing kind="desk" />}</span>
                <span>
                  <strong>{o.title || "Your thing"}{o.qty > 1 ? ` × ${o.qty}` : ""}</strong>
                  <small>{LABEL[o.status]} · Ordered {new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}{city?.city ? ` · Shipping to ${city.city}, ${city.country}` : ""}</small>
                  {at >= 0 && <span className="otrack" aria-hidden="true">{STEPS.map((s, i) => <i key={s} className={i <= at ? "on" : ""} />)}</span>}
                </span>
                <span className="orow-total num">${((o.amount_cents ?? 0) / 100).toFixed(2)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
