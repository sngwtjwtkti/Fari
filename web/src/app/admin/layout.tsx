import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getMe } from "@/lib/me";
import { Logo } from "@/components/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import "@/components/admin/admin.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/signin?next=/admin");
  if (!me.admin) notFound();
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/make" className="adm-logo"><Logo size={22} /><span>Admin</span></Link>
        <AdminNav />
        <Link href="/profile" className="adm-me">{me.email}</Link>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
