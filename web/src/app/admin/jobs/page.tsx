"use client";
import Link from "next/link";
import { useState } from "react";
import { useAdmin, must, fmt } from "@/components/admin/useAdmin";

type J = { id: string; project_id: string; kind: string; status: string; attempts: number; output: Record<string, unknown> | null; created_at: string; finished_at: string | null; projects: { title: string } | null };

export default function Jobs() {
  const [status, setStatus] = useState("all");
  const { sb, data, error, act, reload } = useAdmin(async (sb) => {
    let q = sb.from("jobs").select("id,project_id,kind,status,attempts,output,created_at,finished_at,projects(title)").order("created_at", { ascending: false }).limit(200);
    if (status !== "all") q = q.eq("status", status);
    return must(await q) as unknown as J[];
  }, [status]);
  const took = (j: J) => j.finished_at ? `${Math.round((new Date(j.finished_at).getTime() - new Date(j.created_at).getTime()) / 1000)} s` : "";
  return (
    <>
      <div className="adm-head">
        <h1>Engine jobs</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>{["all", "queued", "running", "done", "failed"].map((s) => <option key={s}>{s}</option>)}</select>
        <button className="adm-btn ghost" onClick={reload}>Refresh</button>
      </div>
      {error && <p className="adm-err">{error}</p>}
      <div className="adm-table-wrap"><table className="adm-table">
        <thead><tr><th>Project</th><th>Kind</th><th>Status</th><th>Tries</th><th>Started</th><th>Took</th><th>Output</th><th /></tr></thead>
        <tbody>{data?.map((j) => (
          <tr key={j.id}>
            <td><Link href={`/make/${j.project_id}`}>{j.projects?.title ?? j.project_id.slice(0, 8)}</Link></td>
            <td>{j.kind}</td><td><em className={`adm-tag j-${j.status}`}>{j.status}</em></td><td className="num">{j.attempts}</td>
            <td>{fmt(j.created_at)}</td><td className="num">{took(j)}</td>
            <td><details><summary>View</summary><pre>{JSON.stringify(j.output, null, 2)}</pre></details></td>
            <td className="adm-actions">
              <button onClick={() => act(sb.rpc("admin_job", { jid: j.id, action: "retry" }))}>Run again</button>
              {(j.status === "queued" || j.status === "running") && <button className="danger" onClick={() => act(sb.rpc("admin_job", { jid: j.id, action: "fail" }))}>Stop</button>}
            </td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}
