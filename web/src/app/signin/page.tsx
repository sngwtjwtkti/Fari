"use client";
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/Logo";
import { supabaseBrowser } from "@/lib/supabase/client";
import "../landing.css";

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
    if (error) { setState("idle"); setError("That didn't send. Wait a minute and press Send link again."); return; }
    setState("sent");
  }

  return (
    <main className="signin">
      <Link href="/" aria-label="Fari home"><Logo size={30} /></Link>
      {state === "sent" ? (
        <div>
          <h1 className="display">Check your email</h1>
          <p>We sent a sign-in link to <strong>{email}</strong>. Open it on this device and you&apos;ll land right back in your project.</p>
        </div>
      ) : (
        <form onSubmit={send} noValidate>
          <h1 className="display">Sign in to make it</h1>
          <p>No password. We&apos;ll email you a link.</p>
          <label htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} aria-invalid={!!error} aria-describedby={error ? "email-err" : undefined} />
          {error && <p id="email-err" role="alert" className="signin-err">{error}</p>}
          <button className="btn btn-primary" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send link"}</button>
        </form>
      )}
    </main>
  );
}
export default function SignIn() { return <Suspense><SignInForm /></Suspense>; }
