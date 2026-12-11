import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { getMe } from "@/components/app/AppShell";
import { NewIdea } from "@/components/app/NewIdea";
import { StudioTile, type TileProps } from "@/components/app/StudioTile";
import { LiveRefresh } from "@/components/app/LiveRefresh";

export const metadata = { title: "Your studio" };
const STAGE: Record<string, [string, string]> = { concept: ["Concept", "concept"], designing: ["Designing", "busy"], checking: ["Being tested", "busy"], ready: ["Ready to make", "ready"], ordered: ["Ordered", "ordered"] };
const ago = (d: string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  return s < 3600 ? "today" : s < 86400 ? "today" : s < 172800 ? "yesterday" : new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};
const money = (c?: number | null) => (c ? `$${Math.round(c / 100)}` : "");

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const me = (await getMe())!;
  const sb = await supabaseServer();
  const { data: projects } = await sb.from("projects").select("id,title,stage,updated_at,price_cents,price_low_cents,price_high_cents").order("updated_at", { ascending: false });
  const ids = (projects ?? []).map((p) => p.id);
  const [{ data: jobs }, { data: versions }] = ids.length
    ? await Promise.all([
        sb.from("jobs").select("project_id,status").in("project_id", ids).in("status", ["queued", "running"]),
        sb.from("versions").select("project_id,number,files").in("project_id", ids).order("number", { ascending: false }),
      ])
    : [{ data: [] }, { data: [] }];
  const busy = new Set((jobs ?? []).map((j) => j.project_id));
  const latest = new Map<string, { number: number; model?: string }>();
  for (const v of versions ?? []) if (!latest.has(v.project_id)) latest.set(v.project_id, { number: v.number, model: (v.files as { model?: string } | null)?.model });
  const models = [...latest.values()].map((v) => v.model).filter(Boolean) as string[];
  const { data: signed } = models.length ? await sb.storage.from("project-files").createSignedUrls(models, 3600) : { data: [] };
  const url = Object.fromEntries((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path, s.signedUrl]));
  const { paid } = await searchParams;

  const tiles: TileProps[] = (projects ?? []).map((p) => {
    const v = latest.get(p.id);
    const working = busy.has(p.id);
    const [status, tone] = working && p.stage !== "designing" && p.stage !== "checking" ? ["Working on it", "busy"] : STAGE[p.stage] ?? ["Concept", "concept"];
    const price = p.price_cents ? money(p.price_cents) : p.price_low_cents ? `${money(p.price_low_cents)} to ${money(p.price_high_cents)}` : "";
    return { id: p.id, href: `/make/${p.id}`, title: p.title, status, tone, meta: [price, ago(p.updated_at)].filter(Boolean).join(", "),
      model: v?.model ? url[v.model] : undefined, cacheKey: v?.model ? `${p.id}:${v.number}` : undefined };
  });

  return (
    <main className="home">
      <LiveRefresh table="projects" />
      {paid && <p className="ap-banner">Payment received. Your plan is active.</p>}
      <NewIdea name={me.name} />
      <section className="studio" aria-labelledby="studio-h">
        <div className="studio-h">
          <h2 id="studio-h">Your studio</h2>
          {tiles.length > 0 && <span>{tiles.length} {tiles.length === 1 ? "thing" : "things"}</span>}
        </div>
        <ul className="tiles">
          {tiles.map((t) => <li key={t.id}><StudioTile {...t} /></li>)}
          <li><StudioTile id="demo" sweepId="sunseeker-demo" href="/make/demo" title="Sunseeker" status="Example" tone="example" meta="A plant pot that follows the sun. Open it and look around." image="sunseeker" /></li>
          {tiles.length === 0 && (
            <li className="tile-first">
              <strong>Your first thing goes here.</strong>
              <p>Describe it above. Fari comes back with a concept and a price range in about a minute, free.</p>
              <Link href="#new" className="btn btn-ink btn-s">Describe it</Link>
            </li>
          )}
        </ul>
      </section>
    </main>
  );
}
