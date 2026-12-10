import Link from "next/link";
import { Logo } from "@/components/Logo";
import { supabaseServer } from "@/lib/supabase/server";
import { UserMenu } from "./UserMenu";
import "./app.css";

// Top bar for signed-in pages: your things, a new idea, and the account menu.
export async function AppHeader({ current }: { current?: "things" | "account" }) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("display_name").eq("id", user.id).single() : { data: null };
  const name = profile?.display_name || user?.email?.split("@")[0] || "";
  return (
    <header className="app-top">
      <div className="app-top-l">
        <Link href="/" aria-label="Fari home"><Logo size={24} tone="light" /></Link>
        <nav aria-label="App">
          <Link href="/make" aria-current={current === "things" ? "page" : undefined}>Your things</Link>
          <Link href="/explore">Explore</Link>
          <Link href="/help">Help</Link>
        </nav>
      </div>
      <div className="app-top-r">
        <Link href="/#top" className="btn btn-s app-new">New idea</Link>
        {user && <UserMenu name={name} email={user.email || ""} />}
      </div>
    </header>
  );
}
