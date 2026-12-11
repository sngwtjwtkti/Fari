import { supabaseServer } from "@/lib/supabase/server";
import { adminReady } from "@/lib/server/admin";
import { stripe, stripeReady, PLAN_PRICES, EXTRA_DESIGN_CENTS } from "@/lib/server/stripe";
import { customerFor, notReady } from "@/lib/server/billing";

// Starts Stripe Checkout for a plan (monthly) or for extra designs (one-off).
export async function POST(req: Request) {
  if (!stripeReady() || !adminReady()) return notReady();
  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const origin = new URL(req.url).origin;
  const customer = await customerFor(user.id, user.email!);
  const back = typeof body.back === "string" && body.back.startsWith("/") ? body.back : "/profile/plan";

  if (body.kind === "extra") {
    const qty = Math.max(1, Math.min(50, Number(body.qty) || 1));
    const s = await stripe<{ url: string }>("POST", "checkout/sessions", {
      mode: "payment", customer, client_reference_id: user.id,
      line_items: [{ quantity: qty, price_data: { currency: "usd", unit_amount: EXTRA_DESIGN_CENTS, product_data: { name: "Extra Fari design", description: "One full, tested design, used any time." } } }],
      metadata: { kind: "extra", user_id: user.id, qty },
      success_url: `${origin}${back}?paid=extra`, cancel_url: `${origin}${back}`,
    });
    return Response.json({ url: s.url });
  }

  const plan = PLAN_PRICES[body.plan as string];
  if (!plan) return Response.json({ error: "Pick a plan." }, { status: 400 });
  const s = await stripe<{ url: string }>("POST", "checkout/sessions", {
    mode: "subscription", customer, client_reference_id: user.id, allow_promotion_codes: true,
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: plan.cents, recurring: { interval: "month" }, product_data: { name: plan.name } } }],
    subscription_data: { metadata: { user_id: user.id, plan: body.plan } },
    metadata: { kind: "plan", user_id: user.id, plan: body.plan },
    success_url: `${origin}${back}?paid=plan`, cancel_url: `${origin}${back}`,
  });
  return Response.json({ url: s.url });
}
