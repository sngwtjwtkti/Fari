import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/Logo";
import { getMe, designsLeft } from "@/lib/me";
import { AppNav } from "./AppNav";
import { Analytics } from "./Analytics";
import "@/components/three/product.css";
import "./shell.css";

export { getMe, designsLeft } from "@/lib/me";
export type { Me } from "@/lib/me";

// The signed-in product. Desktop: one light bar on top. Phone: a native tab bar at the bottom.
export async function AppShell({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/signin?next=/make");
  const left = designsLeft(me);
  const total = me.allowance + me.extra;
  const pct = total ? Math.round((left / total) * 100) : 0;
  return (
    <div className="app">
      <Analytics id={me.id} email={me.email} name={me.name} plan={me.plan} />
      <header className="bar">
        <Link href="/make" className="bar-logo" aria-label="Home"><Logo size={24} /></Link>
        <AppNav where="top" />
        <div className="bar-r">
          <Link href="/profile/plan" className={`left-pill${left ? "" : " none"}`}>
            <span className="left-ring" style={{ ["--p" as string]: `${pct}%` }} aria-hidden="true" />
            {me.plan === "free" && !me.extra ? <>Free plan<b>Upgrade</b></> : <><span className="num">{left}</span>&nbsp;{left === 1 ? "design left" : "designs left"}</>}
          </Link>
          <Link href="/profile" className="me-btn" aria-label="Your profile">{me.name.slice(0, 1).toUpperCase()}</Link>
        </div>
      </header>
      <div className="app-main">{children}</div>
      <AppNav where="bottom" />
    </div>
  );
}
