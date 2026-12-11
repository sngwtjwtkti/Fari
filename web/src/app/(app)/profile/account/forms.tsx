"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Field } from "@/components/auth/AuthShell";
import { supabaseBrowser } from "@/lib/supabase/client";
import { authMessage, EMAIL_RE } from "@/lib/auth";
import { CodeInput } from "@/components/auth/CodeInput";
import "@/components/auth/sheet.css";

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
  const [step, setStep] = useState<"edit" | "code">("edit"); const [code, setCode] = useState("");
  const router = useRouter();
  const checking = useRef(false);
  async function send(e: React.FormEvent) {
    e.preventDefault(); if (!EMAIL_RE.test(email)) { setS({ kind: "err", text: "Enter a full email address." }); return; }
    setBusy(true); const { error } = await supabaseBrowser().auth.updateUser({ email }); setBusy(false);
    if (error) { setS({ kind: "err", text: authMessage(error.message) }); return; }
    setStep("code"); setS({ kind: "ok", text: `We sent a 6-digit code to ${email}.` });
  }
  async function verify(token: string) {
    if (checking.current) return; checking.current = true;
    setBusy(true); const { error } = await supabaseBrowser().auth.verifyOtp({ email, token, type: "email_change" }); setBusy(false); checking.current = false;
    if (error) { setCode(""); setS({ kind: "err", text: "That code doesn't match. Check the latest email." }); return; }
    setStep("edit"); setS({ kind: "ok", text: "Email changed." }); router.refresh();
  }
  if (step === "code") return <div className="form-code"><Note s={s} /><CodeInput value={code} onChange={setCode} onDone={verify} disabled={busy} error={s?.kind === "err"} /><button className="sheet-link" style={{ margin: "12px 0 0" }} onClick={() => { setStep("edit"); setS(null); }}>Use a different email</button></div>;
  return <form onSubmit={send}><Field id="email" label="Email" type="email" value={email} autoComplete="email" onChange={(e) => { setEmail(e.target.value); setS(null); }} /><Note s={s} /><button className="btn btn-ink btn-s" disabled={busy || email === current}>{busy ? "Sending…" : "Change email"}</button></form>;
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
