"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { PayButton } from "@/components/app/Pay";
import { money, orderQuote } from "@/lib/pricing";
import { track } from "@/lib/track";

// "Design it" on a concept: uses one design from your plan and starts the engine.
export function DesignIt({ id }: { id: string }) {
  const [state, setState] = useState<"idle" | "busy" | "upgrade" | "error">("idle");
  async function go() {
    setState("busy"); track("design_requested", { project: id });
    const { data, error } = await supabaseBrowser().rpc("request_design", { p_project: id });
    if (error) { setState("error"); return; }
    setState(data === "upgrade" ? "upgrade" : "idle");
  }
  return (
    <div className="ws-cta">
      <strong>Ready for the real design?</strong>
      <p>Fari designs every part, writes the firmware, runs every test and gives you an exact price. Uses one design from your plan.</p>
      {state === "upgrade" ? <Upgrade /> : <button className="btn btn-brand btn-s" onClick={go} disabled={state === "busy"}>{state === "busy" ? "Starting…" : "Design it"}</button>}
      {state === "error" && <small className="pay-err">That didn&apos;t start. Try again in a moment.</small>}
    </div>
  );
}

export function Upgrade() {
  const path = usePathname();
  return (
    <div className="ws-up">
      <PayButton endpoint="/api/billing/checkout" body={{ plan: "maker", back: path }} className="btn btn-brand btn-s">Get Maker, $29/month</PayButton>
      <Link href="/profile/plan" className="btn btn-ghost btn-s">See all plans</Link>
    </div>
  );
}

export function OrderButton({ id, partsCents }: { id: string; partsCents: number }) {
  const q = orderQuote(partsCents, 1);
  return <PayButton endpoint="/api/orders/checkout" body={{ project: id, qty: 1 }} className="btn btn-signal btn-s">Order for {money(q.unit)}</PayButton>;
}

export function ProjectMenu({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (!open) return;
    const c = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", c); return () => document.removeEventListener("mousedown", c);
  }, [open]);
  async function rename() {
    const t = prompt("Rename this project", title); if (!t?.trim()) return;
    await fetch(`/api/projects/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: t }) });
    setOpen(false); router.refresh(); location.reload();
  }
  async function remove() {
    if (!confirm(`Delete "${title}" and all its files? This can't be undone.`)) return;
    const r = await fetch(`/api/projects/${id}`, { method: "DELETE" });
    if (r.ok) router.push("/make"); else alert((await r.json()).error);
  }
  return (
    <div className="pmenu" ref={ref}>
      <button className="pmenu-btn" aria-label="Project options" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><circle cx="4" cy="9" r="1.6" fill="currentColor" /><circle cx="9" cy="9" r="1.6" fill="currentColor" /><circle cx="14" cy="9" r="1.6" fill="currentColor" /></svg>
      </button>
      {open && <div className="pmenu-pop" role="menu"><button role="menuitem" onClick={rename}>Rename</button><Link role="menuitem" href="/make">All your things</Link><button role="menuitem" className="danger" onClick={remove}>Delete project</button></div>}
    </div>
  );
}
