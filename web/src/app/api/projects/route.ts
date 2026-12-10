import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Starts a project: the first message queues the concept job for the engine (database trigger).
export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to start a project." }, { status: 401 });
  const { brief } = await req.json().catch(() => ({ brief: "" }));
  const text = String(brief ?? "").trim().slice(0, 2000);
  if (text.length < 8) return NextResponse.json({ error: "Describe your thing in a sentence or two." }, { status: 400 });
  const title = text.split(/[.!?\n]/)[0].replace(/^(i want|make me|build me|a|an)\s+/i, "").slice(0, 60);
  const { data: proj, error } = await supabase.from("projects").insert({ brief: text, title: title.charAt(0).toUpperCase() + title.slice(1) }).select("id").single();
  if (error || !proj) return NextResponse.json({ error: "Couldn't create the project." }, { status: 500 });
  const { error: mErr } = await supabase.from("messages").insert({ project_id: proj.id, role: "user", body: text });
  if (mErr) return NextResponse.json({ error: "Couldn't save your message." }, { status: 500 });
  return NextResponse.json({ id: proj.id });
}
