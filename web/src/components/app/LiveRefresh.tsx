"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";

// Re-renders the page only when your rows change, so statuses update without a reload.
export function LiveRefresh({ table }: { table: string }) {
  const router = useRouter();
  useEffect(() => {
    const sb = supabaseBrowser();
    let t: ReturnType<typeof setTimeout>;
    const ch = sb.channel(`live-${table}`).on("postgres_changes", { event: "*", schema: "public", table }, () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 600); }).subscribe();
    const back = () => { if (document.visibilityState === "visible") router.refresh(); };
    document.addEventListener("visibilitychange", back);
    return () => { sb.removeChannel(ch); clearTimeout(t); document.removeEventListener("visibilitychange", back); };
  }, [router, table]);
  return null;
}
