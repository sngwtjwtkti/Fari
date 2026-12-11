"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", out); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="me" ref={ref}>
      <button className="me-btn" aria-label="Your account" aria-expanded={open} onClick={() => setOpen((o) => !o)}>{name.slice(0, 1).toUpperCase()}</button>
      {open && (
        <div className="me-pop" role="menu">
          <div className="me-who"><strong>{name}</strong><span>{email}</span></div>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)}>Settings</Link>
          <Link role="menuitem" href="/billing" onClick={() => setOpen(false)}>Plan and invoices</Link>
          <Link role="menuitem" href="/help" onClick={() => setOpen(false)}>Help</Link>
          <form action="/auth/signout" method="post"><button role="menuitem" type="submit">Sign out</button></form>
        </div>
      )}
    </div>
  );
}
