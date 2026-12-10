// Server-only database access with the secret key, for things a person can't do on their own row (webhooks, payments).
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = () => process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export const adminReady = () => !!KEY();

export async function admin<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const r = await fetch(`${URL_}/rest/v1/${path}`, {
    method,
    headers: { apikey: KEY(), Authorization: `Bearer ${KEY()}`, "content-type": "application/json", Prefer: "return=representation" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`db ${r.status}: ${text.slice(0, 300)}`);
  return (text ? JSON.parse(text) : null) as T;
}
