"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  studio: <><path d="M3 15.5h14" /><path d="M5.5 15.5V9.8a4.5 4.5 0 0 1 9 0v5.7" /><circle cx="10" cy="5" r="1.2" /></>,
  box: <><path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z" /><path d="M3 6.5 10 10l7-3.5M10 10v7" /></>,
  card: <><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" /><path d="M2.5 8.5h15M6 12.5h3" /></>,
  you: <><circle cx="10" cy="7" r="3.2" /><path d="M3.8 17a6.2 6.2 0 0 1 12.4 0" /></>,
  plus: <path d="M10 4v12M4 10h12" />,
};
const TOP: [string, string, keyof typeof I][] = [["/make", "Studio", "studio"], ["/orders", "Orders", "box"], ["/billing", "Plan", "card"]];
const BOTTOM: [string, string, keyof typeof I][] = [["/make", "Studio", "studio"], ["/orders", "Orders", "box"], ["/make#new", "New", "plus"], ["/billing", "Plan", "card"], ["/account", "You", "you"]];

const Icon = ({ k }: { k: keyof typeof I }) => <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[k]}</svg>;

export function AppNav({ where }: { where: "top" | "bottom" }) {
  const path = usePathname();
  const items = where === "top" ? TOP : BOTTOM;
  return (
    <nav className={where === "top" ? "bar-nav" : "tabbar"} aria-label="App">
      {items.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined} className={icon === "plus" ? "tab-new" : undefined}>
          {where === "bottom" && <Icon k={icon} />}<span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
