"use client";
// Product analytics. PostHog loads after the page is interactive so it never slows anything down.
type PH = typeof import("posthog-js").default;
let ph: PH | null = null;
let loading: Promise<PH | null> | null = null;
const queue: ((p: PH) => void)[] = [];

export function loadAnalytics() {
  if (loading || typeof window === "undefined") return loading;
  loading = import("posthog-js").then(({ default: posthog }) => {
    posthog.init("phc_wCNyKmynZvbHEGmUot5RbKttimWkr9w7J8ssQwWvk47f", {
      api_host: "/ingest", ui_host: "https://us.posthog.com", person_profiles: "identified_only",
      capture_pageview: false, capture_pageleave: true, defaults: "2025-05-24",
    });
    posthog.register({ app: "fari" });
    ph = posthog; queue.splice(0).forEach((f) => f(posthog));
    return posthog;
  }).catch(() => null);
  return loading;
}
const withPH = (f: (p: PH) => void) => { if (ph) f(ph); else { queue.push(f); loadAnalytics(); } };
export const track = (event: string, props?: Record<string, unknown>) => withPH((p) => p.capture(event, props));
export const identify = (id: string, props: Record<string, unknown>) => withPH((p) => { if (p.get_distinct_id() !== id) p.identify(id, props); else p.setPersonProperties(props); });
export const resetAnalytics = () => withPH((p) => p.reset());
