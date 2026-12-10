"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <path d="M3 10.5 10 4l7 6.5V17a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1z" />,
  box: <><path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z" /><path d="M3 6.5 10 10l7-3.5M10 10v7" /></>,
  card: <><rect x="2.5" y="4.5" width="15" height="11" rx="2.5" /><path d="M2.5 8.5h15M6 12.5h3" /></>,
  gear: <><circle cx="10" cy="10" r="2.6" /><path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" /></>,
  help: <><circle cx="10" cy="10" r="7.5" /><path d="M7.8 7.8a2.3 2.3 0 1 1 3.2 2.1c-.7.3-1 .8-1 1.5M10 14h.01" /></>,
};
const ITEMS: [string, string, keyof typeof I][] = [["/make", "Home", "home"], ["/orders", "Orders", "box"], ["/billing", "Plan & billing", "card"], ["/account", "Settings", "gear"], ["/help", "Help", "help"]];

export function AppNav() {
  const path = usePathname();
  return (
    <nav className="side-nav" aria-label="App">
      {ITEMS.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[icon]}</svg>
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
