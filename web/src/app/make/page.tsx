import Link from "next/link";
import { Logo } from "@/components/Logo";
import { supabaseServer } from "@/lib/supabase/server";
import "../landing.css";
import "./list.css";

const STAGE: Record<string, string> = { concept: "Concept", designing: "Designing", checking: "Testing", ready: "Ready to make", ordered: "Ordered" };

export default async function Projects() {
  const supabase = await supabaseServer();
  const { data: projects } = await supabase.from("projects").select("id,title,stage,updated_at").order("updated_at", { ascending: false });
  return (
    <div className="landing">
      <header className="top"><Link href="/" aria-label="Fari home"><Logo size={28} /></Link><Link href="/" className="btn btn-primary">New idea</Link></header>
      <main className="list">
        <h1 className="display">Your things</h1>
        {!projects?.length ? (
          <div className="list-empty">
            <p>Nothing here yet. Describe something you wish existed and Fari will design it.</p>
            <Link href="/" className="btn btn-cobalt">Describe an idea</Link>
          </div>
        ) : (
          <ul>
            {projects.map((p) => (
              <li key={p.id}><Link href={`/make/${p.id}`}><strong>{p.title}</strong><span>{STAGE[p.stage]}</span></Link></li>
            ))}
          </ul>
        )}
        <p className="list-example">Want to see a finished one? <Link href="/make/demo">Open Sunseeker</Link>.</p>
      </main>
    </div>
  );
}
