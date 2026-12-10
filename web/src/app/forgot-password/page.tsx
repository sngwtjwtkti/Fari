"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE } from "@/lib/auth";

function Forgot() {
  const params = useSearchParams();
  const [email, setEmail] = useState(params.get("email") || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(params.get("expired") ? "That reset link has expired or was already used. Ask for a new one below." : "");
  const [sent, setSent] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) { setError("Enter your full email address, like you@example.com."); return; }
    setBusy(true); setError("");
    const { error } = await supabaseBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset-password` });
    setBusy(false);
    if (error) { setError(authMessage(error.message)); return; }
    setSent(true);
  }

  return (
    <AuthShell side={<>Locked{" "}<br />out?</>} lede={<>It happens. We&apos;ll send a link that lets you choose a new password.</>}>
      {sent ? (
        <div aria-live="polite">
          <h1>Check your email</h1>
          <p className="auth-sub">If <strong>{email}</strong> has a Fari account, a reset link is on its way. It expires in an hour.</p>
          <Link href="/signin" className="btn btn-ink btn-wide">Back to sign in</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <h1>Reset your password</h1>
          <p className="auth-sub">Remembered it? <Link href="/signin">Sign in</Link></p>
          {error && <p role="alert" className="form-err">{error}</p>}
          <Field id="email" label="Email" type="email" autoComplete="email" autoFocus value={email} placeholder="you@example.com" onChange={(e) => { setEmail(e.target.value); setError(""); }} />
          <button className="btn btn-cobalt btn-wide" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
    </AuthShell>
  );
}
export default function ForgotPassword() { return <Suspense><Forgot /></Suspense>; }
