import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth";

// Lands every emailed link and OAuth return: confirms sign-up, signs in, or opens password reset.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  let next = safeNext(url.searchParams.get("next"));
  const supabase = await supabaseServer();
  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
    if (type === "recovery") next = "/reset-password";
  }
  if (!ok) {
    const back = next === "/reset-password" ? "/forgot-password?expired=1" : `/signin?error=link&next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(new URL(back, url.origin));
  }
  return NextResponse.redirect(new URL(next, url.origin));
}
