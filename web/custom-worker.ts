// Wraps the OpenNext worker. Next.js puts route-group chunks under paths like /_next/static/chunks/app/(site)/…;
// newer browsers request them percent-encoded (%28site%29) and the asset server answers with a redirect back to the
// unencoded path, which loops. Here we decode those paths and serve the file directly.
// @ts-expect-error generated at build time by opennextjs-cloudflare
import handler from "./.open-next/worker.js";

type Env = { ASSETS: { fetch: (r: Request) => Promise<Response> } } & Record<string, unknown>;

export default {
  async fetch(request: Request, env: Env, ctx: unknown) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/_next/static/")) {
      const decoded = decodeURIComponent(url.pathname);
      const res = await env.ASSETS.fetch(new Request(new URL(decoded + url.search, url.origin), request));
      if (res.status === 200) {
        const out = new Response(res.body, res);
        out.headers.set("cache-control", "public, max-age=31536000, immutable");
        return out;
      }
    }
    return handler.fetch(request, env, ctx);
  },
};
