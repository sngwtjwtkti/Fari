"use client";
import Link from "next/link";
import { useState } from "react";
import { useAdmin, must, fmt, usd } from "@/components/admin/useAdmin";

type P = { id: string; title: string; brief: string; stage: string; owner: string; price_cents: number | null; created_at: string; updated_at: string };

export default function Projects() {
  const [stage, setStage] = useState("all");
  const { sb, data, error, act } = useAdmin(async (sb) => {
    let q = sb.from("projects").select("id,title,brief,stage,owner,price_cents,created_at,updated_at").order("updated_at", { ascending: false }).limit(300);
    if (stage !== "all") q = q.eq("stage", stage);
    const [projects, users] = await Promise.all([q, sb.rpc("admin_users", { q: "" })]);
    const emails = Object.fromEntries(must<{ id: string; email: string }[]>(users).map((u) => [u.id, u.email]));
    return must<P[]>(projects).map((p) => ({ ...p, email: emails[p.owner] ?? p.owner }));
  }, [stage]);
  return (
    <>
      <div className="adm-head">
        <h1>Projects <small>{data?.length ?? ""}</small></h1>
        <select value={stage} onChange={(e) => setStage(e.target.value)}>{["all", "concept", "designing", "checking", "ready", "ordered"].map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>Project</th><th>Owner</th><th>Stage</th><th>Price</th><th>Updated</th><th /></tr></thead>
        <tbody>{data?.map((p) => (
          <tr key={p.id}>
            <td><Link href={`/make/${p.id}`}><b>{p.title}</b></Link><br /><small className="adm-clip">{p.brief}</small></td>
            <td>{p.email}</td><td><em className={`adm-tag s-${p.stage}`}>{p.stage}</em></td>
            <td className="num">{p.price_cents ? usd(p.price_cents) : "—"}</td><td>{fmt(p.updated_at)}</td>
            <td className="adm-actions"><Link href={`/make/${p.id}`}>Open</Link><button className="danger" onClick={() => { if (confirm(`Delete "${p.title}"?`)) act(sb.rpc("admin_delete_project", { pid: p.id })); }}>Delete</button></td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
