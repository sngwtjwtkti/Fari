import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { supabaseServer } from "@/lib/supabase/server";
import { AppNav } from "./AppNav";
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

// The signed-in product: a sidebar on desktop, a tab bar on phones, and your plan always in view.
export async function AppShell({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/signin?next=/make");
  const left = Math.max(0, me.allowance - me.used) + me.extra;
  return (
    <div className="shell">
      <aside className="side">
        <Link href="/make" className="side-logo" aria-label="Fari home"><Logo size={26} /></Link>
        <Link href="/make#new" className="btn btn-brand side-new"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>New idea</Link>
        <AppNav />
        <div className="side-plan">
          <div className="side-plan-top"><strong>{me.plan === "free" ? "Free plan" : `${me.plan[0].toUpperCase()}${me.plan.slice(1)} plan`}</strong><Link href="/billing">{me.plan === "free" ? "Upgrade" : "Manage"}</Link></div>
          {me.plan === "free" && !me.extra
            ? <p>Concepts are free. Full, tested designs come with a plan.</p>
            : <><div className="side-meter" aria-hidden="true"><i style={{ width: `${me.allowance ? Math.min(100, (me.used / me.allowance) * 100) : 0}%` }} /></div><p><b className="num">{left}</b> full {left === 1 ? "design" : "designs"} left{me.extra ? `, including ${me.extra} extra` : " this month"}</p></>}
        </div>
        <Link href="/account" className="side-me">
          <span className="avatar-s">{me.name.slice(0, 1).toUpperCase()}</span>
          <span><strong>{me.name}</strong><small>{me.email}</small></span>
        </Link>
      </aside>
      <div className="shell-main">{children}</div>
    </div>
  );
}
