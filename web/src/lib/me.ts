import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";

export type Me = { id: string; email: string; name: string; plan: string; used: number; allowance: number; extra: number; periodEnd: string | null; since: string; admin: boolean };
const ALLOW: Record<string, number> = { free: 0, maker: 3, pro: 15, studio: 80 };

// Who's signed in, read once per request. The token is checked locally, and the profile and
// admin flag load together, so every app screen costs one round trip, not four.
export const getMe = cache(async (): Promise<Me | null> => {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getClaims();
  const c = data?.claims;
  if (!c?.sub) return null;
  const [{ data: p }, admin] = await Promise.all([
    sb.from("profiles").select("display_name,plan,designs_used,extra_designs,period_end,created_at").eq("id", c.sub).single(),
    sb.rpc("is_admin").then((r) => r.data === true, () => false),
  ]);
  const email = (c.email as string) ?? "";
  return { id: c.sub, email, name: p?.display_name || email.split("@")[0] || "", plan: p?.plan ?? "free", used: p?.designs_used ?? 0,
    allowance: ALLOW[p?.plan ?? "free"] ?? 0, extra: p?.extra_designs ?? 0, periodEnd: p?.period_end ?? null, since: p?.created_at ?? "", admin };
});
export const designsLeft = (me: Me) => Math.max(0, me.allowance - me.used) + me.extra;
