"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { Providers } from "@/components/auth/Providers";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE, safeNext, strength } from "@/lib/auth";

const LABEL = ["", "Too weak", "Okay", "Good", "Strong"];

function SignUpForm() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("next"));
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [resent, setResent] = useState(false);
  const s = strength(password);
  const redirect = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) { setError("Tell us what to call you."); return; }
    if (!EMAIL_RE.test(email)) { setError("Enter your full email address, like you@example.com."); return; }
    if (password.length < 8) { setError("Use a password with at least 8 characters."); return; }
    setBusy(true);
    const { data, error } = await supabaseBrowser().auth.signUp({
      email, password, options: { emailRedirectTo: redirect(), data: { name: name.trim() } },
    });
    setBusy(false);
    if (error) { setError(authMessage(error.message)); return; }
    if (data.user && data.user.identities?.length === 0) { setError("That email already has an account. Sign in instead."); return; }
    if (data.session) { router.replace(next); router.refresh(); return; }
    setSent(true);
  }

  async function resend() {
    const { error } = await supabaseBrowser().auth.resend({ type: "signup", email, options: { emailRedirectTo: redirect() } });
    if (error) setError(authMessage(error.message)); else setResent(true);
  }

  const side = <>Make the<br />first one.</>;
  const lede = <>Describe a thing that doesn&apos;t exist yet. Fari designs it, <strong>proves it works</strong>, and has it made.</>;

  if (sent) return (
    <AuthShell side={side} lede={lede}>
      <div aria-live="polite">
        <div className="sent-mark"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg></div>
        <h1>Confirm your email</h1>
        <p className="auth-sub">We sent a link to <strong>{email}</strong>. Open it to switch on your account{next.startsWith("/make/new") ? " and Fari will start on your idea" : ""}.</p>
        {error && <p role="alert" className="form-err">{error}</p>}
        {resent ? <p className="form-ok">Sent again. It can take a minute to arrive; check spam too.</p>
          : <button className="link-btn" onClick={resend}>Didn&apos;t get it? Send it again</button>}
      </div>
    </AuthShell>
  );

  return (
    <AuthShell side={side} lede={lede}>
      <h1>Create your account</h1>
      <p className="auth-sub">Already have one? <Link href={`/signin?next=${encodeURIComponent(next)}`}>Sign in</Link></p>
      <Providers next={next} />
      <form onSubmit={submit} noValidate>
        {error && <p role="alert" className="form-err">{error}{error.includes("already has an account") && <> <Link href={`/signin?next=${encodeURIComponent(next)}`}>Sign in</Link></>}</p>}
        <Field id="name" label="Your name" autoComplete="name" autoFocus value={name} placeholder="Alex" onChange={(e) => { setName(e.target.value); setError(""); }} />
        <Field id="email" label="Email" type="email" autoComplete="email" value={email} placeholder="you@example.com" onChange={(e) => { setEmail(e.target.value); setError(""); }} />
        <Field id="password" label="Password" type="password" autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
        <div className="meter" data-s={s} aria-hidden="true"><i /><i /><i /><i /></div>
        <p className="field-hint">{password ? LABEL[s] : "At least 8 characters."}</p>
        <button className="btn btn-cobalt btn-wide" style={{ marginTop: 18 }} disabled={busy}>{busy ? "Creating your account…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}

export default function SignUp() { return <Suspense><SignUpForm /></Suspense>; }
