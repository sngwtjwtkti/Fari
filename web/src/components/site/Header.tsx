"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/Logo";
import { supabaseBrowser } from "@/lib/supabase/client";
import { openAuth } from "@/lib/authSheet";

type Item = { href: string; label: string; desc: string };
type Menu = { label: string; href?: string; items?: Item[] };

const MENUS: Menu[] = [
  { label: "Product", items: [
    { href: "/how-it-works", label: "How it works", desc: "From one sentence to a tested design" },
    { href: "/how-it-works#tests", label: "Testing and proof", desc: "The checks every design must pass" },
    { href: "/make/demo", label: "Example project", desc: "Open Sunseeker and look around" },
    { href: "/pricing", label: "Pricing", desc: "Free to start, plans from $29" },
  ] },
  { label: "Ideas", href: "/explore" },
  { label: "Pricing", href: "/pricing" },
  { label: "Resources", items: [
    { href: "/blog", label: "Blog", desc: "How things get designed and made" },
    { href: "/help", label: "Help center", desc: "Answers to common questions" },
    { href: "/changelog", label: "Changelog", desc: "What's new on Fari" },
    { href: "/legal/acceptable-use", label: "Safety rules", desc: "What Fari won't make, and why" },
  ] },
  { label: "Company", items: [
    { href: "/about", label: "About", desc: "Why Fari exists" },
    { href: "/contact", label: "Contact", desc: "Talk to a person" },
    { href: "/legal", label: "Legal", desc: "Terms, privacy and policies" },
  ] },
];

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const [solid, setSolid] = useState(false);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const sb = supabaseBrowser();
    sb.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(!!s));
    const onScroll = () => setSolid(window.scrollY > 12);
    onScroll(); window.addEventListener("scroll", onScroll, { passive: true });
    return () => { sub.subscription.unsubscribe(); window.removeEventListener("scroll", onScroll); };
  }, []);
  useEffect(() => { setOpen(null); setDrawer(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !navRef.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  useEffect(() => { document.body.style.overflow = drawer ? "hidden" : ""; }, [drawer]);

  const cta = signedIn
    ? <Link href="/make" className="btn btn-s hdr-cta">Your things</Link>
    : <><button className="hdr-link hdr-signin" onClick={() => openAuth({ mode: "signin" })}>Sign in</button><button className="btn btn-s hdr-cta" onClick={() => openAuth({ mode: "signup" })}>Start making</button></>;

  return (
    <header className={`hdr${solid ? " hdr-solid" : ""}${drawer ? " hdr-open" : ""}`}>
      <div className="hdr-in">
        <Link href="/" aria-label="Fari home" className="hdr-logo"><Logo size={26} /></Link>
        <nav ref={navRef} className="hdr-nav" aria-label="Main">
          {MENUS.map((m) => m.items ? (
            <div key={m.label} className="hdr-menu" onMouseEnter={() => setOpen(m.label)} onMouseLeave={() => setOpen(null)}>
              <button className="hdr-link" aria-expanded={open === m.label} onClick={() => setOpen(m.label)}>
                {m.label}<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
              </button>
              {open === m.label && (
                <div className="hdr-pop">
                  {m.items.map((i) => (
                    <Link key={i.href} href={i.href} className="hdr-item"><strong>{i.label}</strong><span>{i.desc}</span></Link>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <Link key={m.label} href={m.href!} className="hdr-link" aria-current={path === m.href ? "page" : undefined}>{m.label}</Link>
          ))}
        </nav>
        <div className="hdr-right">{signedIn !== null && cta}</div>
        <button className="hdr-burger" aria-label={drawer ? "Close menu" : "Open menu"} aria-expanded={drawer} onClick={() => setDrawer((d) => !d)}>
          <span /><span />
        </button>
      </div>
      {drawer && (
        <div className="hdr-drawer">
          {MENUS.map((m) => m.items ? (
            <div key={m.label} className="drawer-group">
              <p>{m.label}</p>
              {m.items.map((i) => <Link key={i.href} href={i.href}>{i.label}</Link>)}
            </div>
          ) : null)}
          <div className="drawer-group">
            <p>More</p>
            <Link href="/explore">Explore ideas</Link>
            <Link href="/pricing">Pricing</Link>
          </div>
          <div className="drawer-cta">
            {signedIn ? <Link href="/make" className="btn btn-cobalt">Your things</Link>
              : <><button className="btn btn-brand" onClick={() => { setDrawer(false); openAuth({ mode: "signup" }); }}>Start making</button><button className="btn btn-ghost" onClick={() => { setDrawer(false); openAuth({ mode: "signin" }); }}>Sign in</button></>}
          </div>
        </div>
      )}
    </header>
  );
}
