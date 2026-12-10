"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { EMAIL_RE } from "@/lib/auth";

const TOPICS = [["general", "General question"], ["support", "Help with a design"], ["orders", "Orders and shipping"], ["press", "Press"], ["partnerships", "Partnerships"], ["legal", "Legal or privacy"]];

export function ContactForm() {
  const initial = useSearchParams().get("topic");
  const [f, setF] = useState({ name: "", email: "", topic: TOPICS.some(([v]) => v === initial) ? initial! : "general", body: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: e.target.value }); setError(""); };

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!f.name.trim()) return setError("Tell us your name.");
    if (!EMAIL_RE.test(f.email)) return setError("Enter a full email address so we can reply.");
    if (f.body.trim().length < 10) return setError("Write a little more so we can help, at least a sentence.");
    setBusy(true);
    const sb = supabaseBrowser();
    const { data: { user } } = await sb.auth.getUser();
    const { error } = await sb.from("contact_messages").insert({ name: f.name.trim(), email: f.email.trim(), topic: f.topic, body: f.body.trim().slice(0, 5000), user_id: user?.id ?? null });
    setBusy(false);
    if (error) return setError("Your message didn't send. Try again in a moment.");
    setDone(true);
  }

  if (done) return <div className="contact-done" role="status"><h2 className="display-n">Message sent.</h2><p>Thanks, {f.name.split(" ")[0]}. We&apos;ll reply to {f.email}, usually within two business days.</p></div>;

  return (
    <form className="form contact-form" onSubmit={send} noValidate>
      {error && <p role="alert" className="form-err">{error}</p>}
      <div className="row2">
        <div><label htmlFor="c-name">Name</label><input id="c-name" autoComplete="name" value={f.name} onChange={set("name")} /></div>
        <div><label htmlFor="c-email">Email</label><input id="c-email" type="email" autoComplete="email" value={f.email} onChange={set("email")} /></div>
      </div>
      <div><label htmlFor="c-topic">What&apos;s it about?</label>
        <select id="c-topic" value={f.topic} onChange={set("topic")}>{TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div><label htmlFor="c-body">Message</label><textarea id="c-body" value={f.body} onChange={set("body")} maxLength={5000} /></div>
      <button className="btn btn-cobalt" disabled={busy}>{busy ? "Sending…" : "Send message"}</button>
    </form>
  );
}
