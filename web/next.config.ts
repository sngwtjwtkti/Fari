import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  devIndicators: false,
  skipTrailingSlashRedirect: true,
  // PostHog through our own domain, so ad blockers don't drop analytics
  async rewrites() {
    return [
      { source: "/ingest/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
      { source: "/ingest/:path*", destination: "https://us.i.posthog.com/:path*" },
    ];
  },
  async redirects() {
    return [
      { source: "/billing", destination: "/profile/plan", permanent: false },
      { source: "/account", destination: "/profile", permanent: false },
    ];
  },
  experimental: { optimizePackageImports: ["three"] },
  images: { remotePatterns: [{ protocol: "https", hostname: "grmnqmtczjjpskbdyciu.supabase.co" }] },
};
export default nextConfig;
