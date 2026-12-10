"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/auth/AuthShell";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE, strength } from "@/lib/auth";

type Status = { kind: "ok" | "err"; text: string } | null;
const Note = ({ s }: { s: Status }) => s ? <p role={s.kind === "err" ? "alert" : "status"} className={s.kind === "ok" ? "form-ok" : "form-err"}>{s.text}</p> : null;

export function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial); const [busy, setBusy] = useState(false); const [s, setS] = useState<Status>(null);
  const router = useRouter();
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!name.trim()) { setS({ kind: "err", text: "Your name can't be empty." }); return; }
    setBusy(true); const sb = supabaseBrowser(); const { data: { user } } = await sb.auth.getUser();
    const { error } = await sb.from("profiles").update({ display_name: name.trim().slice(0, 80) }).eq("id", user!.id);
    setBusy(false); setS(error ? { kind: "err", text: "Couldn't save your name. Try again." } : { kind: "ok", text: "Saved." }); router.refresh();
  }
  return <form onSubmit={save}><Field id="name" label="Name" value={name} autoComplete="name" onChange={(e) => { setName(e.target.value); setS(null); }} /><Note s={s} /><button className="btn btn-ink btn-s" disabled={busy || name === initial}>{busy ? "Saving…" : "Save name"}</button></form>;
}

export function EmailForm({ current }: { current: string }) {
  const [email, setEmail] = useState(current); const [busy, setBusy] = useState(false); const [s, setS] = useState<Status>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (!EMAIL_RE.test(email)) { setS({ kind: "err", text: "Enter a full email address." }); return; }
    setBusy(true);
    const { error } = await supabaseBrowser().auth.updateUser({ email }, { emailRedirectTo: `${location.origin}/auth/callback?next=/account` });
    setBusy(false);
    setS(error ? { kind: "err", text: authMessage(error.message) } : { kind: "ok", text: `Check ${email} and ${current} for confirmation links. The change happens once you open them.` });
  }
  return <form onSubmit={save}><Field id="email" label="Email" type="email" value={email} autoComplete="email" onChange={(e) => { setEmail(e.target.value); setS(null); }} /><Note s={s} /><button className="btn btn-ink btn-s" disabled={busy || email === current}>{busy ? "Sending…" : "Change email"}</button></form>;
}

export function PasswordForm() {
  const [pw, setPw] = useState(""); const [busy, setBusy] = useState(false); const [s, setS] = useState<Status>(null);
  async function save(e: React.FormEvent) {
    e.preventDefault(); if (pw.length < 8) { setS({ kind: "err", text: "Use at least 8 characters." }); return; }
    setBusy(true); const { error } = await supabaseBrowser().auth.updateUser({ password: pw }); setBusy(false);
    if (error) { setS({ kind: "err", text: authMessage(error.message) }); return; }
    setPw(""); setS({ kind: "ok", text: "Password saved." });
  }
  return <form onSubmit={save}><Field id="newpw" label="New password" type="password" autoComplete="new-password" value={pw} onChange={(e) => { setPw(e.target.value); setS(null); }} /><div className="meter" data-s={strength(pw)} aria-hidden="true" style={{ marginTop: -8, marginBottom: 16 }}><i /><i /><i /><i /></div><Note s={s} /><button className="btn btn-ink btn-s" disabled={busy || !pw}>{busy ? "Saving…" : "Save password"}</button></form>;
}

export function DeleteForm() {
  const [text, setText] = useState(""); const [busy, setBusy] = useState(false); const [s, setS] = useState<Status>(null);
  const router = useRouter();
  async function del(e: React.FormEvent) {
    e.preventDefault(); if (text !== "DELETE") return;
    setBusy(true); const sb = supabaseBrowser();
    const { error } = await sb.rpc("delete_my_account");
    if (error) { setBusy(false); setS({ kind: "err", text: "Couldn't delete your account. Write to us from the contact page and we'll do it by hand." }); return; }
    await sb.auth.signOut(); router.replace("/?deleted=1"); router.refresh();
  }
  return <form onSubmit={del}><Field id="confirm-del" label='Type DELETE to confirm' value={text} autoComplete="off" onChange={(e) => setText(e.target.value)} /><Note s={s} /><button className="btn btn-danger btn-s" disabled={busy || text !== "DELETE"}>{busy ? "Deleting…" : "Delete my account"}</button></form>;
}
