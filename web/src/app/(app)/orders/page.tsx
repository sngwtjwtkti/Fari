import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { getMe } from "@/lib/me";
import { Drawing } from "@/components/site/Drawing";
import { LiveRefresh } from "@/components/app/LiveRefresh";
import { OrderArt } from "@/components/app/OrderArt";

export const metadata = { title: "Orders" };
const STEPS: [string, string][] = [["paid", "Paid"], ["in_production", "Being made"], ["shipped", "On its way"], ["delivered", "Delivered"]];
const LABEL: Record<string, string> = { paid: "Paid, sourcing parts", in_production: "Being made", shipped: "On its way", delivered: "Delivered", cancelled: "Cancelled", refunded: "Refunded" };

export default async function Orders({ searchParams }: { searchParams: Promise<{ placed?: string }> }) {
  const [sb, me] = await Promise.all([supabaseServer(), getMe()]);
  const { data: orders } = await sb.from("orders").select("id,project_id,status,amount_cents,qty,created_at,title,shipping").eq("owner", me!.id).in("status", ["paid", "in_production", "shipped", "delivered", "cancelled", "refunded"]).order("created_at", { ascending: false });
  const pids = [...new Set((orders ?? []).map((o) => o.project_id))];
  const { data: versions } = pids.length ? await sb.from("versions").select("project_id,number,files").in("project_id", pids).order("number", { ascending: false }) : { data: [] };
  const latest = new Map<string, { n: number; model?: string }>();
  for (const v of versions ?? []) if (!latest.has(v.project_id)) latest.set(v.project_id, { n: v.number, model: (v.files as { model?: string } | null)?.model });
  const paths = [...latest.values()].map((v) => v.model).filter(Boolean) as string[];
  const { data: signed } = paths.length ? await sb.storage.from("project-files").createSignedUrls(paths, 3600) : { data: [] };
  const url = Object.fromEntries((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path, s.signedUrl]));
  const { placed } = await searchParams;
  return (
    <main>
      <LiveRefresh table="orders" />
      <div className="ap-head"><div><h1 className="display">Orders</h1><p>Everything being made for you, and where it is right now.</p></div></div>
      {placed && <p className="ap-banner">Order placed. It shows up here as soon as the payment clears.</p>}
      {!orders?.length ? (
        <section className="oempty sweep" style={{ ["--wall" as string]: "#e3f3ff", ["--floor" as string]: "#c6e5ff" }}>
          <div>
            <Drawing kind="home" className="oempty-obj" />
            <h2>Nothing on its way yet</h2>
            <p>When one of your designs passes every check, press Order in it. It&apos;s made, tested on the bench and shipped to you, and you can follow it here.</p>
            <Link href="/make" className="btn btn-ink">Back to your studio</Link>
          </div>
        </section>
      ) : (
        <div className="olist">
          {orders.map((o) => {
            const at = STEPS.findIndex(([s]) => s === o.status);
            const addr = (o.shipping as { address?: { city?: string; country?: string } } | null)?.address;
            const v = latest.get(o.project_id);
            return (
              <Link key={o.id} href={`/make/${o.project_id}`} className="orow">
                <OrderArt id={o.project_id} model={v?.model ? url[v.model] : undefined} cacheKey={v ? `${o.project_id}:${v.n}` : undefined} />
                <span>
                  <strong>{o.title || "Your thing"}{o.qty > 1 ? ` × ${o.qty}` : ""}</strong>
                  <small>{LABEL[o.status]}. Ordered {new Date(o.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}{addr?.city ? `, shipping to ${addr.city}` : ""}</small>
                  {at >= 0 && <span className="otrack">{STEPS.map(([s, l], i) => <span key={s} className={i <= at ? "on" : ""}>{l}</span>)}</span>}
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
