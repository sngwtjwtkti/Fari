import { supabaseServer } from "@/lib/supabase/server";

// Rename or delete one of your projects.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await supabaseServer();
  const { title } = await req.json().catch(() => ({}));
  const t = String(title ?? "").trim().slice(0, 60);
  if (!t) return Response.json({ error: "Give it a name." }, { status: 400 });
  const { error } = await sb.from("projects").update({ title: t }).eq("id", id);
  return error ? Response.json({ error: "Couldn't rename it." }, { status: 400 }) : Response.json({ ok: true });
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const sb = await supabaseServer();
  const { error } = await sb.from("projects").delete().eq("id", id);
  return error ? Response.json({ error: "Projects with orders can't be deleted." }, { status: 409 }) : Response.json({ ok: true });
}
