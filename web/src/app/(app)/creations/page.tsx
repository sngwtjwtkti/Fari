import Link from "next/link";
import { supabaseServer } from "@/lib/supabase/server";
import { getMe } from "@/lib/me";
import { StudioTile, type TileProps } from "@/components/app/StudioTile";
import { LiveRefresh } from "@/components/app/LiveRefresh";

export const metadata = { title: "Your creations" };
const STAGE: Record<string, [string, string]> = { concept: ["Concept", "concept"], designing: ["Designing", "busy"], checking: ["Being tested", "busy"], ready: ["Ready to make", "ready"], ordered: ["Ordered", "ordered"] };
const when = (d: string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  return s < 86400 ? "today" : s < 172800 ? "yesterday" : new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};
const money = (c?: number | null) => (c ? `$${Math.round(c / 100)}` : "");

export default async function Creations() {
  const [sb, me] = await Promise.all([supabaseServer(), getMe()]);
  // one round trip for everything; row security keeps it to your own things
  const [{ data: projects }, { data: jobs }, { data: versions }] = await Promise.all([
    sb.from("projects").select("id,title,stage,updated_at,price_cents,price_low_cents,price_high_cents").eq("owner", me!.id).order("updated_at", { ascending: false }),
    sb.from("jobs").select("project_id,status").in("status", ["queued", "running"]),
    sb.from("versions").select("project_id,number,files").order("number", { ascending: false }),
  ]);
  const mine = new Set((projects ?? []).map((p) => p.id));
  const busy = new Set((jobs ?? []).filter((j) => mine.has(j.project_id)).map((j) => j.project_id));
  const latest = new Map<string, { number: number; model?: string }>();
  for (const v of versions ?? []) if (mine.has(v.project_id) && !latest.has(v.project_id)) latest.set(v.project_id, { number: v.number, model: (v.files as { model?: string } | null)?.model });
  const models = [...latest.values()].map((v) => v.model).filter(Boolean) as string[];
  const { data: signed } = models.length ? await sb.storage.from("project-files").createSignedUrls(models, 3600) : { data: [] };
  const url = Object.fromEntries((signed ?? []).filter((s) => s.path && s.signedUrl).map((s) => [s.path, s.signedUrl]));

  const tiles: TileProps[] = (projects ?? []).map((p) => {
    const v = latest.get(p.id);
    const [status, tone] = busy.has(p.id) && p.stage !== "designing" && p.stage !== "checking" ? ["Working on it", "busy"] : STAGE[p.stage] ?? ["Concept", "concept"];
    const price = p.price_cents ? money(p.price_cents) : p.price_low_cents ? `${money(p.price_low_cents)} to ${money(p.price_high_cents)}` : "";
    return { id: p.id, href: `/make/${p.id}`, title: p.title, status, tone, meta: [price, when(p.updated_at)].filter(Boolean).join(", "),
      model: v?.model ? url[v.model] : undefined, cacheKey: v?.model ? `${p.id}:${v.number}` : undefined };
  });

  return (
    <main>
      <LiveRefresh table="projects" />
      <div className="ap-head"><div><h1 className="display">Your creations</h1><p>{tiles.length ? `${tiles.length} ${tiles.length === 1 ? "thing" : "things"} so far. Tap one to keep going.` : "Everything you describe lands here."}</p></div></div>
      <ul className="tiles">
        {tiles.map((t) => <li key={t.id}><StudioTile {...t} /></li>)}
        {tiles.length === 0 && (
          <li className="tile-first">
            <strong>Your first thing goes here.</strong>
            <p>Describe it on Home. Fari comes back with a concept and a price range in about a minute, free.</p>
            <Link href="/make" className="btn btn-ink btn-s">Describe it</Link>
          </li>
        )}
        <li><StudioTile id="demo" sweepId="sunseeker-demo" href="/make/demo" title="Sunseeker" status="Example" tone="example" meta="A plant pot that follows the sun." image="sunseeker" /></li>
      </ul>
    </main>
  );
}
