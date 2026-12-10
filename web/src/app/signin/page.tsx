"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Logo, Mark } from "@/components/Logo";
import { supabaseBrowser } from "@/lib/supabase/client";
import "../account.css";

function SignInForm() {
  const next = useSearchParams().get("next") || "/make";
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) { setError("Enter a full email address, like you@example.com."); return; }
    setState("sending"); setError("");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email, options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) { setState("idle"); setError("The link didn't send. Wait a minute and press Send link again."); return; }
    setState("sent");
  }

  return (
    <main className="signin">
      <div className="signin-side">
        <Link href="/" aria-label="Fari home"><Logo size={26} tone="light" /></Link>
        <h2 className="display signin-big">{next.startsWith("/make/new") ? <>Almost<br />there.</> : <>Welcome<br />back.</>}</h2>
        <p className="signin-quote">{next.startsWith("/make/new")
          ? <>Your idea is saved. Sign in and Fari starts on it right away: concept first, then the design, then <strong>every test</strong>.</>
          : <>Pick up where you left off. Your projects, tests and build sheets are waiting.</>}</p>
      </div>
      <div className="signin-form">
        {state === "sent" ? (
          <div className="sent" aria-live="polite">
            <div className="sent-icon"><Mark size={26} /></div>
            <h1>Check your email</h1>
            <p>We sent a sign-in link to <strong>{email}</strong>. Open it on this device and you&apos;ll land right back in your project.</p>
            <button className="btn btn-quiet btn-s" onClick={() => setState("idle")}>Use a different email</button>
          </div>
        ) : (
          <form onSubmit={send} noValidate>
            <h1>Sign in to Fari</h1>
            <p>No password. We&apos;ll email you a link.</p>
            <label htmlFor="email">Email</label>
            <input id="email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} aria-invalid={!!error} aria-describedby={error ? "email-err" : undefined} placeholder="you@example.com" />
            {error && <p id="email-err" role="alert" className="signin-err">{error}</p>}
            <button className="btn btn-cobalt" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send link"}</button>
          </form>
        )}
      </div>
    </main>
  );
}
export default function SignIn() { return <Suspense><SignInForm /></Suspense>; }
