"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { Providers } from "@/components/auth/Providers";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE, safeNext } from "@/lib/auth";

function MailIcon() {
  return <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>;
}

function SignInForm() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const starting = next.startsWith("/make/new");
  const [mode, setMode] = useState<"password" | "link">("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(params.get("error") === "link" ? "That sign-in link has expired or was already used. Sign in again below." : "");
  const [unconfirmed, setUnconfirmed] = useState(false);
  const [resent, setResent] = useState(false);
  const redirect = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setUnconfirmed(false);
    if (!EMAIL_RE.test(email)) { setError("Enter your full email address, like you@example.com."); return; }
    if (mode === "password" && !password) { setError("Enter your password, or switch to Email link."); return; }
    setBusy(true);
    const sb = supabaseBrowser();
    if (mode === "password") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) {
        setBusy(false); setError(authMessage(error.message));
        if (error.message.toLowerCase().includes("not confirmed")) setUnconfirmed(true);
        return;
      }
      router.replace(next); router.refresh();
      return;
    }
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect(), shouldCreateUser: true } });
    setBusy(false);
    if (error) { setError(authMessage(error.message)); return; }
    setSent(true);
  }

  async function resend() {
    const { error } = await supabaseBrowser().auth.resend({ type: "signup", email, options: { emailRedirectTo: redirect() } });
    if (error) setError(authMessage(error.message)); else setResent(true);
  }

  const side = starting ? <>Almost<br />there.</> : <>Welcome<br />back.</>;
  const lede = starting
    ? <>Your idea is saved. Sign in and Fari starts on it right away: concept first, then the design, then <strong>every test</strong>.</>
    : <>Your projects, test results and build sheets are where you left them.</>;

  if (sent) return (
    <AuthShell side={side} lede={lede}>
      <div aria-live="polite">
        <div className="sent-mark"><MailIcon /></div>
        <h1>Check your email</h1>
        <p className="auth-sub">We sent a sign-in link to <strong>{email}</strong>. Open it on this device and you&apos;ll land right where you were going. It works once and expires in an hour.</p>
        <button className="link-btn" onClick={() => setSent(false)}>Use a different email</button>
      </div>
    </AuthShell>
  );

  return (
    <AuthShell side={side} lede={lede}>
      <h1>Sign in to Fari</h1>
      <p className="auth-sub">New here? <Link href={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
      <Providers next={next} />
      <div className="auth-tabs" role="tablist" aria-label="How to sign in">
        <button role="tab" type="button" aria-selected={mode === "password"} onClick={() => { setMode("password"); setError(""); }}>Password</button>
        <button role="tab" type="button" aria-selected={mode === "link"} onClick={() => { setMode("link"); setError(""); }}>Email link</button>
      </div>
      <form onSubmit={submit} noValidate>
        {error && <p role="alert" className="form-err">{error}</p>}
        {unconfirmed && (resent
          ? <p className="form-ok">Sent. Check your inbox for the confirmation link.</p>
          : <p className="form-ok"><button type="button" className="link-btn" onClick={resend}>Send the confirmation email again</button></p>)}
        <Field id="email" label="Email" type="email" autoComplete="email" autoFocus value={email} placeholder="you@example.com"
          onChange={(e) => { setEmail(e.target.value); setError(""); }} />
        {mode === "password" ? (
          <Field id="password" label="Password" type="password" autoComplete="current-password" value={password}
            aside={<Link href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}>Forgot password?</Link>}
            onChange={(e) => { setPassword(e.target.value); setError(""); }} />
        ) : (
          <p className="field-hint" style={{ marginTop: -6, marginBottom: 16 }}>We&apos;ll email you a link that signs you in. No password needed.</p>
        )}
        <button className="btn btn-cobalt btn-wide" disabled={busy}>
          {busy ? (mode === "password" ? "Signing in…" : "Sending…") : (mode === "password" ? "Sign in" : "Email me a link")}
        </button>
      </form>
    </AuthShell>
  );
}

export default function SignIn() { return <Suspense><SignInForm /></Suspense>; }
