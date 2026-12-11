"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const ITEMS = [["/admin", "Overview"], ["/admin/users", "Users"], ["/admin/projects", "Projects"], ["/admin/jobs", "Engine jobs"], ["/admin/orders", "Orders"], ["/admin/inbox", "Inbox"]];
export function AdminNav() {
  const p = usePathname();
  return <nav className="adm-nav">{ITEMS.map(([h, l]) => <Link key={h} href={h} aria-current={p === h ? "page" : undefined}>{l}</Link>)}</nav>;
}
