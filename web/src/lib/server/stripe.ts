// A small Stripe client over fetch, so it runs on Cloudflare Workers without the Node SDK.
const KEY = () => process.env.STRIPE_SECRET_KEY || "";
export const stripeReady = () => KEY().startsWith("sk_");

function form(obj: Record<string, unknown>, prefix = "", out: string[] = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((x, i) => (typeof x === "object" ? form(x as Record<string, unknown>, `${key}[${i}]`, out) : out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(x))}`)));
    else if (typeof v === "object") form(v as Record<string, unknown>, key, out);
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out.join("&");
}

export async function stripe<T = Record<string, unknown>>(method: "GET" | "POST", path: string, params?: Record<string, unknown>): Promise<T> {
  const url = `https://api.stripe.com/v1/${path}${method === "GET" && params ? `?${form(params)}` : ""}`;
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${KEY()}`, "content-type": "application/x-www-form-urlencoded", "Stripe-Version": "2024-06-20" },
    body: method === "POST" && params ? form(params) : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`stripe ${r.status}: ${(j as { error?: { message?: string } }).error?.message ?? "error"}`);
  return j as T;
}

// Checks the Stripe-Signature header (t=…,v1=…) with HMAC-SHA256 over "t.payload".
export async function verifyStripe(payload: string, header: string | null, secret: string, tolerance = 300) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = Number(parts.t); const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > tolerance) return false;
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(`${t}.${payload}`));
  const hex = [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, "0")).join("");
  return sigs.some((s) => s.length === hex.length && [...s].every((c, i) => c === hex[i]));
}

export const PLAN_PRICES: Record<string, { name: string; cents: number }> = {
  maker: { name: "Fari Maker", cents: 2900 },
  pro: { name: "Fari Pro", cents: 9900 },
  studio: { name: "Fari Studio", cents: 49900 },
};
export const EXTRA_DESIGN_CENTS = 1500;
export const SHIP_COUNTRIES = ["US", "GB", "IL", "DE", "FR", "NL", "BE", "AT", "IE", "IT", "ES", "PT", "SE", "DK", "FI", "PL", "CZ", "LU"];
