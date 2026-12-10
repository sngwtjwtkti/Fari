"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, strength } from "@/lib/auth";

export default function ResetPassword() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { supabaseBrowser().auth.getUser().then(({ data }) => setReady(!!data.user)); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password.length < 8) { setError("Use at least 8 characters."); return; }
    if (password !== confirm) { setError("The two passwords don't match."); return; }
    setBusy(true); setError("");
    const { error } = await supabaseBrowser().auth.updateUser({ password });
    setBusy(false);
    if (error) { setError(authMessage(error.message)); return; }
    router.replace("/make?updated=password"); router.refresh();
  }

  return (
    <AuthShell side={<>New{" "}<br />password.</>} lede={<>Pick something long. A short sentence works better than a clever word.</>}>
      {ready === false ? (
        <div>
          <h1>This link has expired</h1>
          <p className="auth-sub">Reset links work once, for an hour. Ask for a new one.</p>
          <Link href="/forgot-password" className="btn btn-cobalt btn-wide">Send a new link</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <h1>Choose a new password</h1>
          <p className="auth-sub">You&apos;ll stay signed in on this device.</p>
          {error && <p role="alert" className="form-err">{error}</p>}
          <Field id="password" label="New password" type="password" autoComplete="new-password" autoFocus value={password} onChange={(e) => { setPassword(e.target.value); setError(""); }} />
          <div className="meter" data-s={strength(password)} aria-hidden="true"><i /><i /><i /><i /></div>
          <div style={{ height: 16 }} />
          <Field id="confirm" label="Type it again" type="password" autoComplete="new-password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError(""); }} />
          <button className="btn btn-cobalt btn-wide" disabled={busy || ready === null}>{busy ? "Saving…" : "Save new password"}</button>
        </form>
      )}
    </AuthShell>
  );
}
