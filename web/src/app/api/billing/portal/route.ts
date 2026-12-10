import { supabaseServer } from "@/lib/supabase/server";
import { adminReady } from "@/lib/server/admin";
import { stripe, stripeReady } from "@/lib/server/stripe";
import { customerFor, notReady } from "@/lib/server/billing";

// Opens Stripe's billing portal: change card, switch plan, cancel, download invoices.
export async function POST(req: Request) {
  if (!stripeReady() || !adminReady()) return notReady();
  const { data: { user } } = await (await supabaseServer()).auth.getUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const customer = await customerFor(user.id, user.email!);
  const s = await stripe<{ url: string }>("POST", "billing_portal/sessions", { customer, return_url: `${new URL(req.url).origin}/billing` });
  return Response.json({ url: s.url });
}
