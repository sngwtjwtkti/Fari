"use client";
import { useAdmin, must, fmt, csv } from "@/components/admin/useAdmin";

type M = { id: string; name: string | null; email: string; topic: string; body: string; created_at: string };
type N = { id: string; email: string; source: string | null; created_at: string };

export default function Inbox() {
  const { data, error } = useAdmin(async (sb) => {
    const [m, n] = await Promise.all([sb.from("contact_messages").select("*").order("created_at", { ascending: false }).limit(300), sb.from("newsletter_signups").select("*").order("created_at", { ascending: false }).limit(2000)]);
    return { messages: must<M[]>(m), news: must<N[]>(n) };
  });
  return (
    <>
      <h1>Inbox</h1>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-two wide">
        <section>
          <h3 className="adm-h3">Contact messages <small>{data?.messages.length ?? ""}</small></h3>
          {data?.messages.map((m) => (
            <article key={m.id} className="adm-card adm-msg">
              <header><b>{m.name || m.email}</b> <em className="adm-tag">{m.topic}</em><small>{fmt(m.created_at)}</small></header>
              <p>{m.body}</p>
              <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: your message to Fari")}`}>Reply to {m.email}</a>
            </article>
          ))}
          {data?.messages.length === 0 && <p className="adm-muted">No messages yet.</p>}
        </section>
        <section>
          <div className="adm-head"><h3 className="adm-h3">Newsletter <small>{data?.news.length ?? ""}</small></h3><button className="adm-btn ghost" onClick={() => csv("fari-newsletter", (data?.news ?? []) as unknown as Record<string, unknown>[])}>Export CSV</button></div>
          <div className="adm-card">{data?.news.map((n) => <p key={n.id} className="adm-kv"><span>{n.email}</span><small>{fmt(n.created_at)}</small></p>)}</div>
        </section>
      </div>
    </>
  );
}
