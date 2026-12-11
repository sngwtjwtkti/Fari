"use client";
import { useState } from "react";
import { useAdmin, must, fmt, csv } from "@/components/admin/useAdmin";

type U = { id: string; email: string; name: string | null; created_at: string; last_sign_in_at: string | null; plan: string; plan_status: string | null; designs_used: number; extra_designs: number; projects: number; orders: number; is_admin: boolean };

export default function Users() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const { sb, data, error, busy, act } = useAdmin<U[]>(async (sb) => must(await sb.rpc("admin_users", { q: term })), [term]);
  return (
    <>
      <div className="adm-head">
        <h1>Users <small>{data?.length ?? ""}</small></h1>
        <form onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }} className="adm-search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search email or name" /><button className="adm-btn">Search</button></form>
        <button className="adm-btn ghost" onClick={() => csv("fari-users", (data ?? []) as unknown as Record<string, unknown>[])}>Export CSV</button>
      </div>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>User</th><th>Plan</th><th>Designs</th><th>Projects</th><th>Orders</th><th>Joined</th><th>Last seen</th><th /></tr></thead>
        <tbody>
          {data?.map((u) => (
            <tr key={u.id}>
              <td><b>{u.email}</b>{u.is_admin && <em className="adm-tag">admin</em>}<br /><small>{u.name}</small></td>
              <td>
                <select value={u.plan ?? "free"} onChange={(e) => act(sb.rpc("admin_update_user", { uid: u.id, new_plan: e.target.value }))}>
                  {["free", "maker", "pro", "studio"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </td>
              <td className="num">{u.designs_used} used, {u.extra_designs} extra
                <div className="adm-mini">
                  <button onClick={() => act(sb.rpc("admin_update_user", { uid: u.id, add_designs: 1 }))}>+1</button>
                  <button onClick={() => act(sb.rpc("admin_update_user", { uid: u.id, add_designs: 5 }))}>+5</button>
                  <button onClick={() => act(sb.rpc("admin_update_user", { uid: u.id, reset_usage: true }))}>Reset</button>
                </div>
              </td>
              <td className="num">{u.projects}</td>
              <td className="num">{u.orders}</td>
              <td>{fmt(u.created_at)}</td>
              <td>{fmt(u.last_sign_in_at)}</td>
              <td className="adm-actions">
                <button onClick={() => act(sb.rpc("admin_set_admin", { target_email: u.email, make: !u.is_admin }))}>{u.is_admin ? "Remove admin" : "Make admin"}</button>
                <button className="danger" onClick={() => { if (confirm(`Delete ${u.email} and everything they made? This can't be undone.`)) act(sb.rpc("admin_delete_user", { uid: u.id })); }}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
      {busy && <p className="adm-muted">Loading…</p>}
    </>
  );
}
