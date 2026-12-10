import type { MetadataRoute } from "next";
const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://fari.david054401.workers.dev";
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/make/", "/account", "/api/", "/auth/", "/lab/"] }], sitemap: `${BASE}/sitemap.xml` };
}
