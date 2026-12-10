import { supabaseServer } from "@/lib/supabase/server";
import { admin, adminReady } from "@/lib/server/admin";
import { stripe, stripeReady, SHIP_COUNTRIES } from "@/lib/server/stripe";
import { customerFor, notReady } from "@/lib/server/billing";
import { orderQuote } from "@/lib/pricing";

// Order a proven design: one total (parts, making, assembly) plus shipping, paid with Stripe Checkout.
export async function POST(req: Request) {
  if (!stripeReady() || !adminReady()) return notReady();
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const { project: id, qty: q } = await req.json().catch(() => ({}));
  const { data: p } = await sb.from("projects").select("id,title,stage,price_cents").eq("id", id).maybeSingle();
  if (!p) return Response.json({ error: "Project not found." }, { status: 404 });
  if (p.stage !== "ready" || !p.price_cents) return Response.json({ error: "This design isn't proven yet. Ordering opens once every check passes." }, { status: 409 });
  const qty = Math.max(1, Math.min(100, Number(q) || 1));
  const quote = orderQuote(p.price_cents, qty);
  const origin = new URL(req.url).origin;
  const customer = await customerFor(user.id, user.email!);
  const [order] = await admin<{ id: string }[]>("POST", "orders", { project_id: p.id, owner: user.id, status: "draft", qty, amount_cents: quote.total, currency: "usd", email: user.email, title: p.title });
  const s = await stripe<{ id: string; url: string }>("POST", "checkout/sessions", {
    mode: "payment", customer, client_reference_id: user.id,
    line_items: [{ quantity: qty, price_data: { currency: "usd", unit_amount: quote.unit, product_data: { name: p.title, description: "Made to your proven design: parts, custom pieces, assembly and testing." } } }],
    shipping_address_collection: { allowed_countries: SHIP_COUNTRIES },
    shipping_options: [{ shipping_rate_data: { type: "fixed_amount", display_name: "Tracked shipping", fixed_amount: { amount: quote.shipping, currency: "usd" }, delivery_estimate: { minimum: { unit: "business_day", value: 10 }, maximum: { unit: "business_day", value: 21 } } } }],
    phone_number_collection: { enabled: true },
    metadata: { kind: "order", user_id: user.id, order_id: order.id, project_id: p.id },
    payment_intent_data: { metadata: { order_id: order.id } },
    success_url: `${origin}/orders?placed=${order.id}`, cancel_url: `${origin}/make/${p.id}`,
  });
  await admin("PATCH", `orders?id=eq.${order.id}`, { stripe_session: s.id, status: "pending" });
  return Response.json({ url: s.url });
}
