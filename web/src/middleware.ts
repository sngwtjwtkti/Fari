import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";

// Keeps the Supabase session fresh and sends signed-out visitors of /make/<id> to sign in.
export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  // getClaims checks the session token locally (asymmetric keys), so no round trip to the auth server on every tap
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims?.sub ? data.claims : null;
  const p = req.nextUrl.pathname;
  if (user && (p === "/signin" || p === "/signup")) {
    const url = req.nextUrl.clone(); url.pathname = safeNext(req.nextUrl.searchParams.get("next")); url.search = "";
    return NextResponse.redirect(url);
  }
  if (!user && ((p.startsWith("/make") && p !== "/make/demo") || ["/account", "/orders", "/billing", "/creations", "/profile", "/admin"].some((x) => p.startsWith(x)))) {
    const url = req.nextUrl.clone(); url.pathname = "/signin"; url.searchParams.set("next", p);
    return NextResponse.redirect(url);
  }
  return res;
}
export const config = { matcher: ["/make/:path*", "/account/:path*", "/orders/:path*", "/billing/:path*", "/creations/:path*", "/profile/:path*", "/admin/:path*", "/signin", "/signup"] };
