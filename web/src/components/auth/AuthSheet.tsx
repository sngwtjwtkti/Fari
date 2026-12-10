"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE, safeNext } from "@/lib/auth";
import type { AuthOpen } from "@/lib/authSheet";
import { Drawing } from "@/components/site/Drawing";
import "./sheet.css";

type Step = "start" | "sent" | "password";

function GoogleG() {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" /><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z" /><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8z" /><path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9z" /></svg>;
}

// The sign-in bottom sheet: Google, or email (a magic link, with a password as a fallback).
export function AuthSheet() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [opts, setOpts] = useState<AuthOpen>({});
  const [step, setStep] = useState<Step>("start");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pwMode, setPwMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState<"" | "google" | "email" | "pw">("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [wait, setWait] = useState(0);
  const [drag, setDrag] = useState(0);
  const sheet = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const dragStart = useRef<number | null>(null);

  const next = safeNext(opts.next, "/make");
  const mode = opts.mode ?? "signup";
  const redirect = () => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  const close = useCallback(() => {
    setShown(false);
    setTimeout(() => {
      setOpen(false); setStep("start"); setError(""); setInfo(""); setPassword(""); setDrag(0);
      lastFocus.current?.focus?.();
      if (opts.closeTo) router.push(opts.closeTo);
    }, 320);
  }, [opts.closeTo, router]);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const d = (e as CustomEvent<AuthOpen>).detail || {};
      lastFocus.current = document.activeElement as HTMLElement;
      setOpts(d); setError(d.error || ""); setInfo(""); setStep("start"); setPwMode(d.mode === "signin" ? "signin" : "signup");
      setOpen(true); requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    };
    window.addEventListener("fari:auth", onOpen);
    return () => window.removeEventListener("fari:auth", onOpen);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => input.current?.focus({ preventScroll: true }), 360);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "Tab" && sheet.current) {
        const f = sheet.current.querySelectorAll<HTMLElement>("button:not(:disabled), input, a[href]");
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = ""; clearTimeout(t); document.removeEventListener("keydown", onKey); };
  }, [open, close]);

  useEffect(() => { if (wait <= 0) return; const id = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(id); }, [wait]);

  async function google() {
    setError(""); setBusy("google");
    try {
      const s = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! } }).then((r) => r.json());
      if (!s?.external?.google) { setBusy(""); setError("Google sign-in is being switched on. Use your email for now; it takes ten seconds."); return; }
    } catch { /* try anyway */ }
    const { error } = await supabaseBrowser().auth.signInWithOAuth({ provider: "google", options: { redirectTo: redirect() } });
    if (error) { setBusy(""); setError("Google sign-in didn't start. Try again, or use your email."); }
  }

  async function emailLink(e?: React.FormEvent) {
    e?.preventDefault();
    if (!EMAIL_RE.test(email)) { setError("Type your full email address, like you@example.com."); input.current?.focus(); return; }
    setError(""); setBusy("email");
    const { error } = await supabaseBrowser().auth.signInWithOtp({ email, options: { emailRedirectTo: redirect(), shouldCreateUser: true } });
    setBusy("");
    if (error) { setError(authMessage(error.message)); return; }
    setStep("sent"); setWait(30);
  }

  async function withPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) { setError("Type your full email address."); return; }
    if (password.length < (pwMode === "signup" ? 8 : 1)) { setError(pwMode === "signup" ? "Use at least 8 characters." : "Type your password."); return; }
    setError(""); setBusy("pw");
    const sb = supabaseBrowser();
    if (pwMode === "signin") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      setBusy("");
      if (error) { setError(authMessage(error.message)); return; }
    } else {
      const { data, error } = await sb.auth.signUp({ email, password, options: { emailRedirectTo: redirect() } });
      setBusy("");
      if (error) { setError(authMessage(error.message)); return; }
      if (data.user && data.user.identities?.length === 0) { setError("That email already has an account. Sign in instead."); setPwMode("signin"); return; }
      if (!data.session) { setStep("sent"); setWait(30); return; }
    }
    setShown(false); setTimeout(() => { setOpen(false); router.push(next); router.refresh(); }, 250);
  }

  // Swipe down on the handle area to close.
  const onDown = (e: React.PointerEvent) => { dragStart.current = e.clientY; (e.target as Element).setPointerCapture?.(e.pointerId); };
  const onMove = (e: React.PointerEvent) => { if (dragStart.current !== null) setDrag(Math.max(0, e.clientY - dragStart.current)); };
  const onUp = () => { if (dragStart.current === null) return; dragStart.current = null; if (drag > 110) close(); else setDrag(0); };

  if (!open) return null;
  const title = step === "sent" ? "Check your inbox" : mode === "signin" ? "Welcome back" : "Let's make something";
  const sub = step === "sent"
    ? <>We sent a link to <strong>{email}</strong>. Tap it on this device and you&apos;re in.</>
    : opts.note || (mode === "signin" ? "Sign in to pick up where you left off." : "Free to start. No card, no engineering degree.");

  return (
    <div className={`sheet-root${shown ? " is-open" : ""}`}>
      <div className="sheet-backdrop" onClick={close} />
      <div ref={sheet} className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" style={drag ? { transform: `translateY(${drag}px)`, transition: "none" } : undefined}>
        <div className="sheet-grab" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className="sheet-handle" />
          <div className="sheet-toys" aria-hidden="true">
            {["kids", "pets", "outdoors", "garden"].map((k, i) => <span key={k} style={{ animationDelay: `${i * .12}s` }}><Drawing kind={k} /></span>)}
          </div>
        </div>
        <button className="sheet-x" onClick={close} aria-label="Close"><svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg></button>

        <div className="sheet-body">
          <h2 id="sheet-title" className="display">{title}</h2>
          <p className="sheet-sub">{sub}</p>
          {error && <p role="alert" className="sheet-err">{error}</p>}
          {info && <p role="status" className="sheet-ok">{info}</p>}

          {step === "start" && <>
            <button className="sheet-google" onClick={google} disabled={!!busy}><GoogleG />{busy === "google" ? "Opening Google…" : "Continue with Google"}</button>
            <div className="sheet-or"><span>or</span></div>
            <form onSubmit={emailLink} noValidate className="sheet-form">
              <label htmlFor="sheet-email" className="sr-only">Email</label>
              <input id="sheet-email" ref={input} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
              <button className="btn btn-brand sheet-main" disabled={!!busy}>{busy === "email" ? "Sending…" : "Continue with email"}</button>
            </form>
            <button className="sheet-link" onClick={() => { setStep("password"); setError(""); }}>Use a password instead</button>
          </>}

          {step === "password" && <form onSubmit={withPassword} noValidate className="sheet-form">
            <div className="sheet-seg" role="tablist" aria-label="Sign in or create an account">
              <button type="button" role="tab" aria-selected={pwMode === "signin"} onClick={() => { setPwMode("signin"); setError(""); }}>Sign in</button>
              <button type="button" role="tab" aria-selected={pwMode === "signup"} onClick={() => { setPwMode("signup"); setError(""); }}>New account</button>
            </div>
            <label htmlFor="sheet-email2" className="sr-only">Email</label>
            <input id="sheet-email2" ref={input} type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
            <label htmlFor="sheet-pw" className="sr-only">Password</label>
            <input id="sheet-pw" type="password" autoComplete={pwMode === "signin" ? "current-password" : "new-password"} placeholder={pwMode === "signin" ? "Your password" : "Pick a password (8+ characters)"} value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
            <button className="btn btn-brand sheet-main" disabled={!!busy}>{busy === "pw" ? "One moment…" : pwMode === "signin" ? "Sign in" : "Create account"}</button>
            <div className="sheet-row">
              <button type="button" className="sheet-link" onClick={() => { setStep("start"); setError(""); }}>Back</button>
              {pwMode === "signin" && <Link className="sheet-link" href={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`} onClick={() => setOpen(false)}>Forgot password?</Link>}
            </div>
          </form>}

          {step === "sent" && <div className="sheet-sent">
            <div className="envelope" aria-hidden="true"><span className="env-back" /><span className="env-letter" /><span className="env-front" /></div>
            <div className="sheet-row">
              <button className="sheet-link" disabled={wait > 0 || !!busy} onClick={() => emailLink()}>{wait > 0 ? `Send again in ${wait}s` : "Send it again"}</button>
              <button className="sheet-link" onClick={() => { setStep("start"); setError(""); }}>Use another email</button>
            </div>
          </div>}

          <p className="sheet-legal">By continuing you agree to the <Link href="/legal/terms" onClick={close}>Terms</Link> and <Link href="/legal/privacy" onClick={close}>Privacy Policy</Link>.</p>
        </div>
      </div>
    </div>
  );
}
