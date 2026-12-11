"use client";
import { useState } from "react";
import { track } from "@/lib/track";

// Buttons that open Stripe: a plan, extra designs, the billing portal, or an order.
export function PayButton({ endpoint, body, children, className = "btn btn-brand" }: { endpoint: string; body?: Record<string, unknown>; children: React.ReactNode; className?: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true); setError(""); track("checkout_opened", { endpoint, ...(body ?? {}) });
    const r = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.url) { location.href = j.url; return; }
    setBusy(false); setError(j.error || "That didn't open. Try again.");
  }
  return <span className="pay"><button className={className} onClick={go} disabled={busy}>{busy ? "Opening…" : children}</button>{error && <small role="alert" className="pay-err">{error}</small>}</span>;
}

export function ExtraDesigns() {
  const [qty, setQty] = useState(1);
  return (
    <>
      <div className="bqty"><button onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Fewer">−</button><span className="num">{qty}</span><button onClick={() => setQty((q) => Math.min(50, q + 1))} aria-label="More">+</button></div>
      <PayButton endpoint="/api/billing/checkout" body={{ kind: "extra", qty }} className="btn btn-ink">Buy {qty} for ${qty * 15}</PayButton>
    </>
  );
}
