"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

// Load something for an admin screen, with reload and a shared error message.
export function useAdmin<T>(load: (sb: ReturnType<typeof supabaseBrowser>) => Promise<T>, deps: unknown[] = []) {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => { setBusy(true); try { setData(await load(sb)); setError(""); } catch (e) { setError((e as Error).message); } setBusy(false); }, [sb, ...deps]);
  useEffect(() => { reload(); }, [reload]);
  const act = useCallback(async (p: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await p; if (error) { setError(error.message); return false; } await reload(); return true;
  }, [reload]);
  return { sb, data, error, busy, reload, act };
}
export const must = <T,>(r: { data: T | null; error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message); return r.data as T; };
export const fmt = (d?: string | null) => d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
export const usd = (c?: number | null) => `$${((c ?? 0) / 100).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export function csv(name: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const blob = new Blob([[keys.join(","), ...rows.map((r) => keys.map((k) => esc(r[k])).join(","))].join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${name}.csv`; a.click();
}
