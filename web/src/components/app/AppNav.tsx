"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2H9v5.2H5.5A1.5 1.5 0 0 1 4 19z" />,
  make: <><path d="m14.5 6.2 3.3 3.3M4 20l6.4-6.4" /><path d="M13.3 4.6a4 4 0 0 1 5.6 5.6l-2.1 2.1-5.6-5.6z" /><path d="M5.5 4.5 9 8M4 6l2-2 4.5 4.5-2 2z" /><path d="m14 15 5 5" /></>,
  you: <><circle cx="12" cy="8.2" r="3.7" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></>,
};
const ITEMS: [string, string, keyof typeof I][] = [["/make", "Home", "home"], ["/creations", "Creations", "make"], ["/profile", "Profile", "you"]];
const on = (path: string, href: string) => path === href || (href !== "/make" && path.startsWith(href + "/")) || (href === "/profile" && path.startsWith("/orders"));

// The floating dock: three places, always one thumb away.
export function AppNav() {
  const path = usePathname();
  return (
    <nav className="dock" aria-label="App">
      {ITEMS.map(([href, label, icon]) => (
        <Link key={href} href={href} prefetch aria-current={on(path, href) ? "page" : undefined} aria-label={label} data-label={label}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{I[icon]}</svg>
        </Link>
      ))}
    </nav>
  );
}
