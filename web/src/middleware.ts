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
  const { data: { user } } = await supabase.auth.getUser();
  const p = req.nextUrl.pathname;
  if (user && (p === "/signin" || p === "/signup")) {
    const url = req.nextUrl.clone(); url.pathname = safeNext(req.nextUrl.searchParams.get("next")); url.search = "";
    return NextResponse.redirect(url);
  }
  if (!user && ((p.startsWith("/make") && p !== "/make/demo") || p.startsWith("/account") || p.startsWith("/orders") || p.startsWith("/billing"))) {
    const url = req.nextUrl.clone(); url.pathname = "/signin"; url.searchParams.set("next", p);
    return NextResponse.redirect(url);
  }
  return res;
}
export const config = { matcher: ["/make/:path*", "/account/:path*", "/orders/:path*", "/billing/:path*", "/signin", "/signup", "/api/:path*", "/auth/:path*"] };
