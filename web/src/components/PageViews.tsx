"use client";
import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { loadAnalytics, track } from "@/lib/track";

// One pageview per screen, for the site and the app.
export function PageViews() {
  const path = usePathname();
  const qs = useSearchParams();
  useEffect(() => {
    const go = () => { loadAnalytics(); track("$pageview", { $current_url: location.href }); };
    const w = window as Window & { requestIdleCallback?: (f: () => void) => void };
    if (w.requestIdleCallback) w.requestIdleCallback(go); else setTimeout(go, 300);
  }, [path, qs]);
  return null;
}
