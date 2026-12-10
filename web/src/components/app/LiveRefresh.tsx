"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

// Re-renders the page when your rows change, so statuses update without a reload.
export function LiveRefresh({ table }: { table: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseBrowser();
    let t: ReturnType<typeof setTimeout>;
    const ch = sb.channel(`live-${table}`).on("postgres_changes", { event: "*", schema: "public", table }, () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 400); }).subscribe();
    const iv = setInterval(() => router.refresh(), 30000);
    return () => { sb.removeChannel(ch); clearInterval(iv); clearTimeout(t); };
  }, [router, table]);
  return null;
}
