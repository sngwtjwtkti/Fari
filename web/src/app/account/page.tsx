import { redirect } from "next/navigation";
import Link from "next/link";
import { AppHeader } from "@/components/app/AppHeader";
import { supabaseServer } from "@/lib/supabase/server";
import { NameForm, EmailForm, PasswordForm, DeleteForm } from "./forms";
import "@/components/auth/auth.css";

export const metadata = { title: "Account settings" };

export default async function Account() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/account");
  const { data: profile } = await supabase.from("profiles").select("display_name, created_at").eq("id", user.id).single();
  const since = new Date(profile?.created_at || user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return (
    <>
      <AppHeader current="account" />
      <main className="settings">
        <h1 className="display">Account</h1>
        <p className="settings-lede">Signed in as {user.email}. Making things since {since}.</p>

        <section className="panel"><div><h2>Your name</h2><p className="panel-desc">How Fari greets you and signs your build sheets.</p></div><NameForm initial={profile?.display_name || ""} /></section>
        <section className="panel"><div><h2>Email</h2><p className="panel-desc">Where sign-in links, order updates and receipts go.</p></div><EmailForm current={user.email || ""} /></section>
        <section className="panel"><div><h2>Password</h2><p className="panel-desc">Set one to sign in without an email link.</p></div><PasswordForm /></section>
        <section className="panel">
          <div><h2>Plan</h2><p className="panel-desc">What you can design each month.</p></div>
          <div className="plan-card"><div><strong>Free</strong><span>Unlimited concepts. Paid plans add full designs and testing.</span></div><Link href="/pricing" className="btn btn-ink btn-s">See plans</Link></div>
        </section>
        <section className="panel"><div><h2>Sign out</h2><p className="panel-desc">Signs you out on this device.</p></div>
          <form action="/auth/signout" method="post"><button className="btn btn-ghost btn-s" type="submit">Sign out</button></form></section>
        <section className="panel panel-danger"><div><h2>Delete account</h2><p className="panel-desc">Removes your account, every project, every design file and every chat. This can&apos;t be undone.</p></div><DeleteForm /></section>
      </main>
    </>
  );
}
