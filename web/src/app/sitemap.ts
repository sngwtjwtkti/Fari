import type { MetadataRoute } from "next";
import { POSTS } from "@/lib/content/blog";
import { LEGAL } from "@/lib/content/legal";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://fari.david054401.workers.dev";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/how-it-works", "/pricing", "/explore", "/about", "/contact", "/help", "/changelog", "/blog", "/legal", "/make/demo", "/signup", "/signin"];
  return [
    ...pages.map((p) => ({ url: BASE + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : .7 })),
    ...POSTS.map((p) => ({ url: `${BASE}/blog/${p.slug}`, lastModified: p.date, priority: .6 })),
    ...LEGAL.map((d) => ({ url: `${BASE}/legal/${d.slug}`, lastModified: d.updated, priority: .3 })),
  ];
}
