import { admin } from "./admin";
import { stripe } from "./stripe";

export type Profile = { id: string; display_name: string | null; plan: string; plan_status: string | null; period_end: string | null; designs_used: number; extra_designs: number; stripe_customer_id: string | null; stripe_subscription_id: string | null };

// The Stripe customer for a person, created on first use.
export async function customerFor(userId: string, email: string) {
  const [p] = await admin<Profile[]>("GET", `profiles?id=eq.${userId}&select=*`);
  if (p?.stripe_customer_id) return p.stripe_customer_id;
  const c = await stripe<{ id: string }>("POST", "customers", { email, name: p?.display_name ?? undefined, metadata: { user_id: userId } });
  await admin("PATCH", `profiles?id=eq.${userId}`, { stripe_customer_id: c.id });
  return c.id;
}

export const notReady = () => Response.json({ error: "Payments are switching on very soon. Your work is saved; try again shortly." }, { status: 503 });
