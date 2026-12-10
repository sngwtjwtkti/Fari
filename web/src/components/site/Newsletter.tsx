"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { EMAIL_RE } from "@/lib/auth";

export function Newsletter({ source = "footer" }: { source?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");
  async function join(e: React.FormEvent) {
    e.preventDefault();
    if (!EMAIL_RE.test(email)) { setError("Enter a full email address."); return; }
    setState("busy"); setError("");
    const { error } = await supabaseBrowser().from("newsletter_signups").insert({ email: email.trim(), source });
    if (error && error.code !== "23505") { setState("idle"); setError("That didn't go through. Try again in a moment."); return; }
    setState("done");
  }
  return (
    <form className="news" onSubmit={join} noValidate>
      <label htmlFor={`news-${source}`}>The build log</label>
      <p>One email a month: things made on Fari, how they were proven, and what&apos;s new.</p>
      {state === "done" ? <p className="news-done" role="status">You&apos;re on the list. See you next month.</p> : (
        <div className="news-row">
          <input id={`news-${source}`} type="email" autoComplete="email" placeholder="you@example.com" value={email}
            aria-invalid={!!error} onChange={(e) => { setEmail(e.target.value); setError(""); }} />
          <button className="btn btn-s" disabled={state === "busy"}>{state === "busy" ? "Joining…" : "Subscribe"}</button>
        </div>
      )}
      {error && <p className="news-err" role="alert">{error}</p>}
    </form>
  );
}
