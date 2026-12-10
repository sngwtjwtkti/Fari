import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { getMe } from "@/components/app/AppShell";
import { NewIdea } from "@/components/app/NewIdea";
import { Drawing } from "@/components/site/Drawing";
import { LiveRefresh } from "@/components/app/LiveRefresh";

export const metadata = { title: "Home" };
const STAGE: Record<string, string> = { concept: "Concept", designing: "Designing", checking: "Being tested", ready: "Ready to make", ordered: "Ordered" };
const ago = (d: string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  return s < 60 ? "just now" : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const me = (await getMe())!;
  const sb = await supabaseServer();
  const { data: projects } = await sb.from("projects").select("id,title,stage,cover_path,updated_at,price_cents,price_low_cents,price_high_cents").order("updated_at", { ascending: false });
  const ids = (projects ?? []).map((p) => p.id);
  const { data: jobs } = ids.length ? await sb.from("jobs").select("project_id,status").in("project_id", ids).in("status", ["queued", "running"]) : { data: [] };
  const busy = new Set((jobs ?? []).map((j) => j.project_id));
  const covers = (projects ?? []).map((p) => p.cover_path).filter(Boolean) as string[];
  const { data: signed } = covers.length ? await sb.storage.from("project-files").createSignedUrls(covers, 3600) : { data: [] };
  const url = Object.fromEntries((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path, s.signedUrl]));
  const { paid } = await searchParams;
  const money = (c?: number | null) => c ? `$${(c / 100).toFixed(0)}` : "";
  return (
    <main>
      <LiveRefresh table="projects" />
      {paid && <p className="ap-banner">Payment received. Your plan is active.</p>}
      <NewIdea name={me.name} />
      <div className="things-h"><h2>Your things</h2><span>{projects?.length ?? 0} {projects?.length === 1 ? "project" : "projects"}</span></div>
      {!projects?.length ? (
        <div className="ap-card ap-empty">
          <Drawing kind="kids" />
          <h2>Nothing here yet</h2>
          <p>Describe your first thing above. Fari comes back with a concept and a price range in about a minute.</p>
        </div>
      ) : null}
      <ul className="pgrid">
        {projects?.map((p) => (
          <li key={p.id}>
            <Link href={`/make/${p.id}`} className="pcard">
              <span className="pcard-art">{p.cover_path && url[p.cover_path]
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={url[p.cover_path]} alt="" />
                : <Drawing kind="desk" />}</span>
              <span className="pcard-body">
                <strong>{p.title}</strong>
                <span className="pcard-meta">
                  <span className={`chip chip-${busy.has(p.id) && p.stage === "ready" ? "designing" : p.stage}`}><i />{busy.has(p.id) && p.stage !== "designing" ? "Working…" : STAGE[p.stage]}</span>
                  <span>{p.price_cents ? money(p.price_cents) : p.price_low_cents ? `${money(p.price_low_cents)}–${money(p.price_high_cents)}` : ""} · {ago(p.updated_at)}</span>
                </span>
              </span>
            </Link>
          </li>
        ))}
        <li>
          <Link href="/make/demo" className="pcard">
            <span className="pcard-art" style={{ background: "#fff1c2" }}><Drawing kind="sunseeker" /></span>
            <span className="pcard-body"><strong>Sunseeker</strong><span className="pcard-meta"><span className="chip chip-ready"><i />Example</span><span>Open it and look around</span></span></span>
          </Link>
        </li>
      </ul>
    </main>
  );
}
