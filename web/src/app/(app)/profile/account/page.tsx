import { getMe } from "@/lib/me";
import { SubHead } from "@/components/app/Rows";
import { NameForm, EmailForm, DeleteForm } from "./forms";
import "@/components/auth/auth.css";

export const metadata = { title: "Account" };

export default async function Account() {
  const me = (await getMe())!;
  return (
    <main className="profile">
      <SubHead title="Account" />
      <section className="card-sec"><h2>Your name</h2><p>How Fari greets you and signs your build sheets.</p><NameForm initial={me.name} /></section>
      <section className="card-sec"><h2>Email</h2><p>Where your sign-in codes, order updates and receipts go. We send a code to the new address to confirm it.</p><EmailForm current={me.email} /></section>
      <section className="card-sec danger" id="delete"><h2>Delete account</h2><p>Removes your account, every project, every design file and every chat. This can&apos;t be undone.</p><DeleteForm /></section>
    </main>
  );
}
