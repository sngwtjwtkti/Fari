import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { supabaseServer } from "@/lib/supabase/server";
import { AppNav } from "./AppNav";
import { UserMenu } from "./UserMenu";
import "@/components/three/product.css";
import "./shell.css";

export type Me = { id: string; email: string; name: string; plan: string; used: number; allowance: number; extra: number; periodEnd: string | null };
const ALLOW: Record<string, number> = { free: 0, maker: 3, pro: 15, studio: 80 };

export async function getMe(): Promise<Me | null> {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: p } = await sb.from("profiles").select("display_name,plan,designs_used,extra_designs,period_end").eq("id", user.id).single();
  return { id: user.id, email: user.email ?? "", name: p?.display_name || user.email?.split("@")[0] || "", plan: p?.plan ?? "free", used: p?.designs_used ?? 0, allowance: ALLOW[p?.plan ?? "free"] ?? 0, extra: p?.extra_designs ?? 0, periodEnd: p?.period_end ?? null };
}
export const designsLeft = (me: Me) => Math.max(0, me.allowance - me.used) + me.extra;

// The signed-in product: one light bar on top, a tab bar on phones, and your designs left always in view.
export async function AppShell({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/signin?next=/make");
  const left = designsLeft(me);
  const total = me.allowance + me.extra;
  const pct = total ? Math.round((left / total) * 100) : 0;
  return (
    <div className="app">
      <header className="bar">
        <Link href="/make" className="bar-logo" aria-label="Your studio"><Logo size={24} /></Link>
        <AppNav where="top" />
        <div className="bar-r">
          <Link href="/billing" className={`left-pill${left ? "" : " none"}`} title="Full designs left">
            <span className="left-ring" style={{ ["--p" as string]: `${pct}%` }} aria-hidden="true" />
            {me.plan === "free" && !me.extra ? <>Free plan<b>Upgrade</b></> : <><span className="num">{left}</span>{left === 1 ? " design left" : " designs left"}</>}
          </Link>
          <UserMenu name={me.name} email={me.email} />
        </div>
      </header>
      <div className="app-main">{children}</div>
      <AppNav where="bottom" />
    </div>
  );
}
