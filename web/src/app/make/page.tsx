import Link from "next/link";
import { Logo } from "@/components/Logo";
import { supabaseServer } from "@/lib/supabase/server";
import "../account.css";

const ORDER = ["concept", "designing", "checking", "ready"];
const STAGE: Record<string, string> = { concept: "Concept", designing: "Designing", checking: "Being tested", ready: "Ready to make", ordered: "Ordered" };

function Bars({ stage }: { stage: string }) {
  const at = stage === "ordered" ? 4 : ORDER.indexOf(stage);
  return <span className="thing-bars" aria-hidden="true">{ORDER.map((s, i) => <i key={s} className={i < at ? "done" : i === at ? "now" : ""} />)}</span>;
}

export const metadata = { title: "Your things" };

export default async function Projects() {
  const supabase = await supabaseServer();
  const { data: projects } = await supabase.from("projects").select("id,title,stage,updated_at").order("updated_at", { ascending: false });
  return (
    <>
      <header className="acct-top">
        <Link href="/" aria-label="Fari home"><Logo size={26} tone="light" /></Link>
        <Link href="/#top" className="btn btn-s btn-new">New idea</Link>
      </header>
      <main className="things">
        <div className="things-head">
          <h1 className="display">Your things</h1>
        </div>
        <ul className="things-grid">
          <li>
            <Link href="/#top" className="thing thing-new">
              <strong>Describe something new</strong>
              <span>One sentence is enough to start.</span>
            </Link>
          </li>
          {projects?.map((p) => (
            <li key={p.id}>
              <Link href={`/make/${p.id}`} className="thing">
                <strong>{p.title}</strong>
                <span className="thing-stage"><span>{STAGE[p.stage]}</span><Bars stage={p.stage} /></span>
              </Link>
            </li>
          ))}
          <li>
            <Link href="/make/demo" className="thing thing-demo">
              <strong>Sunseeker</strong>
              <span className="thing-stage"><span>Example project, ready to make</span><Bars stage="ordered" /></span>
            </Link>
          </li>
        </ul>
      </main>
    </>
  );
}
