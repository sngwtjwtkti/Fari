"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <><path d="M3.5 9.2 10 3.8l6.5 5.4V16a1 1 0 0 1-1 1h-3.2v-4.6H7.7V17H4.5a1 1 0 0 1-1-1z" /></>,
  make: <><rect x="3" y="3" width="6" height="6" rx="1.6" /><rect x="11" y="3" width="6" height="6" rx="1.6" /><rect x="3" y="11" width="6" height="6" rx="1.6" /><rect x="11" y="11" width="6" height="6" rx="1.6" /></>,
  box: <><path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z" /><path d="M3 6.5 10 10l7-3.5M10 10v7" /></>,
  you: <><circle cx="10" cy="7" r="3.2" /><path d="M3.8 17a6.2 6.2 0 0 1 12.4 0" /></>,
};
const ITEMS: [string, string, keyof typeof I][] = [["/make", "Home", "home"], ["/creations", "Creations", "make"], ["/orders", "Orders", "box"], ["/profile", "Profile", "you"]];
const active = (path: string, href: string) => path === href || (href !== "/make" && path.startsWith(href + "/"));

export function AppNav({ where }: { where: "top" | "bottom" }) {
  const path = usePathname();
  const items = where === "top" ? ITEMS.slice(0, 3) : ITEMS;
  return (
    <nav className={where === "top" ? "bar-nav" : "tabbar"} aria-label="App">
      {items.map(([href, label, icon]) => (
        <Link key={href} href={href} prefetch aria-current={active(path, href) ? "page" : undefined}>
          {where === "bottom" && <svg width="24" height="24" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[icon]}</svg>}
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
