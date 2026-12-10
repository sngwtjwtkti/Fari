"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);
  const initials = (name || email).trim().split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="umenu" ref={ref}>
      <button className="avatar" aria-haspopup="menu" aria-expanded={open} aria-label={`Account menu for ${name}`} onClick={() => setOpen((o) => !o)}>{initials}</button>
      {open && (
        <div className="umenu-pop" role="menu">
          <div className="umenu-who"><strong>{name}</strong><span>{email}</span></div>
          <Link role="menuitem" href="/make" onClick={() => setOpen(false)}>Your things</Link>
          <Link role="menuitem" href="/account" onClick={() => setOpen(false)}>Account settings</Link>
          <Link role="menuitem" href="/pricing" onClick={() => setOpen(false)}>Plans and pricing</Link>
          <Link role="menuitem" href="/help" onClick={() => setOpen(false)}>Help center</Link>
          <form action="/auth/signout" method="post"><button role="menuitem" type="submit">Sign out</button></form>
        </div>
      )}
    </div>
  );
}
