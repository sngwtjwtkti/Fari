import { admin } from "@/lib/server/admin";
import { stripe, verifyStripe } from "@/lib/server/stripe";

type Obj = Record<string, unknown> & { id: string; metadata?: Record<string, string> };

// Stripe tells us about payments here; it's the only place plans and orders change state.
export async function POST(req: Request) {
  const payload = await req.text();
  if (!(await verifyStripe(payload, req.headers.get("stripe-signature"), process.env.STRIPE_WEBHOOK_SECRET || ""))) return new Response("bad signature", { status: 400 });
  const evt = JSON.parse(payload) as { type: string; data: { object: Obj } };
  const o = evt.data.object;
  try {
    if (evt.type === "checkout.session.completed") {
      const m = o.metadata ?? {};
      if (m.kind === "plan" && o.subscription) {
        const sub = await stripe<Obj & { status: string; current_period_end: number }>("GET", `subscriptions/${o.subscription}`);
        await admin("PATCH", `profiles?id=eq.${m.user_id}`, { plan: m.plan, plan_status: sub.status, period_end: new Date(sub.current_period_end * 1000).toISOString(), designs_used: 0, stripe_subscription_id: sub.id, stripe_customer_id: o.customer });
      } else if (m.kind === "extra") {
        const [p] = await admin<{ extra_designs: number }[]>("GET", `profiles?id=eq.${m.user_id}&select=extra_designs`);
        await admin("PATCH", `profiles?id=eq.${m.user_id}`, { extra_designs: (p?.extra_designs ?? 0) + Number(m.qty || 1) });
      } else if (m.kind === "order") {
        const d = (o.shipping_details ?? (o as { collected_information?: { shipping_details?: unknown } }).collected_information?.shipping_details ?? null);
        await admin("PATCH", `orders?id=eq.${m.order_id}`, { status: "paid", paid_at: new Date().toISOString(), shipping: d, amount_cents: o.amount_total, stripe_payment_intent: o.payment_intent });
        await admin("PATCH", `projects?id=eq.${m.project_id}`, { stage: "ordered" });
        await admin("POST", "messages", { project_id: m.project_id, role: "fari", kind: "text", body: "Order received, thank you! I'm sourcing the parts now. You'll get an email when it goes into production and again when it ships." });
      }
    } else if (evt.type === "customer.subscription.updated" || evt.type === "customer.subscription.deleted") {
      const sub = o as Obj & { status: string; current_period_end: number; customer: string };
      const gone = evt.type === "customer.subscription.deleted" || ["canceled", "unpaid", "incomplete_expired"].includes(sub.status);
      await admin("PATCH", `profiles?stripe_customer_id=eq.${sub.customer}`, gone
        ? { plan: "free", plan_status: sub.status, stripe_subscription_id: null }
        : { plan_status: sub.status, period_end: new Date(sub.current_period_end * 1000).toISOString(), ...(sub.metadata?.plan ? { plan: sub.metadata.plan } : {}) });
    } else if (evt.type === "invoice.paid") {
      const inv = o as Obj & { customer: string; billing_reason?: string };
      if (inv.billing_reason === "subscription_cycle") await admin("PATCH", `profiles?stripe_customer_id=eq.${inv.customer}`, { designs_used: 0 });
    } else if (evt.type === "charge.refunded") {
      const pi = (o as { payment_intent?: string }).payment_intent;
      if (pi) await admin("PATCH", `orders?stripe_payment_intent=eq.${pi}`, { status: "refunded" });
    }
  } catch (e) {
    console.error("stripe webhook", evt.type, e);
    return new Response("retry", { status: 500 });
  }
  return new Response("ok");
}
