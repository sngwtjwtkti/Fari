"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Workspace } from "@/components/workspace/Workspace";
import { DesignIt, OrderButton, ProjectMenu, Upgrade } from "@/components/workspace/ProjectActions";
import type { WorkInfo } from "@/components/workspace/WorkCard";
import { track } from "@/lib/track";
import type { Check, Message, Part, ProjectView, Stage } from "@/lib/types";

type Row = Record<string, unknown>;
const WORKING: Record<string, string> = {
  concept: "Reading your idea and sketching a concept…",
  build: "Designing it and running every test. This takes a few minutes; you can leave and come back.",
  revise: "Working on your change and re-running the tests…",
};

// The engine writes plain rows; this turns them into what the workspace shows, and keeps it live.
export function LiveProject({ id }: { id: string }) {
  const sb = useMemo(() => supabaseBrowser(), []);
  const [project, setProject] = useState<Row | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [version, setVersion] = useState<Row | null>(null);
  const [job, setJob] = useState<Row | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [missing, setMissing] = useState(false);

  const load = useCallback(async () => {
    const [p, m, v, j] = await Promise.all([
      sb.from("projects").select("*").eq("id", id).maybeSingle(),
      sb.from("messages").select("*").eq("project_id", id).order("created_at"),
      sb.from("versions").select("*").eq("project_id", id).order("number", { ascending: false }).limit(1).maybeSingle(),
      sb.from("jobs").select("*").eq("project_id", id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (!p.data) { setMissing(true); return; }
    setProject(p.data); setMessages((m.data ?? []) as Message[]); setVersion(v.data); setJob(j.data);
  }, [sb, id]);

  useEffect(() => {
    load();
    const ch = sb.channel(`project-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `project_id=eq.${id}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "jobs", filter: `project_id=eq.${id}` }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "versions", filter: `project_id=eq.${id}` }, load)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "projects", filter: `id=eq.${id}` }, load)
      .subscribe();
    return () => { sb.removeChannel(ch); };
  }, [sb, id, load]);

  // Backup for the live channel: while the engine is working, ask every 2.5 s; when the tab comes back, ask at once.
  const active = !!job && (job.status === "queued" || job.status === "running");
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onShow); window.addEventListener("online", load);
    const id = active ? setInterval(() => { if (document.visibilityState === "visible") load(); }, 2500) : undefined;
    return () => { document.removeEventListener("visibilitychange", onShow); window.removeEventListener("online", load); if (id) clearInterval(id); };
  }, [active, load]);

  // files live in a private bucket: sign short-lived links for what we show
  useEffect(() => {
    const files = (version?.files ?? {}) as Record<string, string | string[]>;
    const paths = [...((files.images as string[]) ?? []), files.model, files.build_sheet, files.firmware, files.step, files.stl].filter(Boolean) as string[];
    const cover = project?.cover_path as string | undefined;
    if (cover && !paths.includes(cover)) paths.unshift(cover);
    if (!paths.length) return;
    sb.storage.from("project-files").createSignedUrls(paths, 3600).then(({ data }) => {
      const out: Record<string, string> = {};
      data?.forEach((d) => { if (d.path && d.signedUrl) out[d.path] = d.signedUrl; });
      setUrls(out);
    });
  }, [sb, version, project]);

  const send = useCallback(async (text: string) => {
    const { error } = await sb.from("messages").insert({ project_id: id, role: "user", body: text });
    if (!error) { load(); track("message_sent", { project: id }); }
    return !error;
  }, [sb, id, load]);

  if (missing) return <main style={{ minHeight: "100dvh", display: "grid", placeContent: "center", color: "var(--steel)", padding: 24, textAlign: "center" }}><p>This project doesn&apos;t exist, or it belongs to another account. Go to <Link href="/make">your things</Link>.</p></main>;
  if (!project) return <main style={{ minHeight: "100dvh" }} aria-busy="true" />;

  const files = (version?.files ?? {}) as Record<string, string | string[]>;
  const gates = (version?.gates ?? {}) as { checks?: Check[] };
  const graph = (version?.graph ?? {}) as { bom?: Part[] };
  const imgs = [project.cover_path as string, ...((files.images as string[]) ?? [])].filter((x, i, a) => x && a.indexOf(x) === i && urls[x]);
  const view: ProjectView = {
    id, title: project.title as string, brief: project.brief as string, stage: project.stage as Stage,
    priceLow: project.price_low_cents as number | undefined, priceHigh: project.price_high_cents as number | undefined,
    price: (project.price_cents as number | null) ?? undefined,
    priceNote: project.price_cents ? undefined : project.price_low_cents ? "Range from the concept. The exact price comes with the tested design." : undefined,
    images: imgs.map((p, i) => ({ src: urls[p], alt: `${project.title} view ${i + 1}` })),
    model: files.model ? urls[files.model as string] : undefined,
    checks: gates.checks ?? [], messages,
    parts: (graph.bom ?? []).map((b) => ({ ...b, unit: typeof b.unit === "number" ? `$${(b.unit as number).toFixed(2)}` : b.unit })),
    buildSheet: files.build_sheet ? urls[files.build_sheet as string] : undefined,
  };
  const working = job && (job.status === "queued" || job.status === "running") ? WORKING[job.kind as string] : null;
  const prog = (job?.progress ?? {}) as { label?: string; pct?: number | null; steps?: { t: number; label: string }[] };
  const work: WorkInfo | null = active && job ? {
    kind: (job.kind as WorkInfo["kind"]) ?? "build",
    label: prog.label ?? (job.status === "queued" ? "Waiting for a free designer" : WORKING[job.kind as string] ?? "Working"),
    pct: typeof prog.pct === "number" ? prog.pct : null,
    steps: prog.steps ?? [],
    since: job.created_at as string,
  } : null;
  const fileList = [
    files.model && urls[files.model as string] && { label: "3D model", note: "GLB, opens in any 3D viewer", href: urls[files.model as string] },
    files.build_sheet && urls[files.build_sheet as string] && { label: "Build sheet", note: "Parts, wiring, test results and assembly steps", href: urls[files.build_sheet as string] },
    ...imgs.map((p, i) => ({ label: `Render ${i + 1}`, note: "High-resolution image", href: urls[p] })),
  ].filter(Boolean) as { label: string; note: string; href: string }[];
  const actions = {
    order: view.stage === "ready" && view.price ? <OrderButton id={id} partsCents={view.price} /> : undefined,
    designIt: <DesignIt id={id} />,
    upgrade: <Upgrade />,
    files: fileList,
    menu: <ProjectMenu id={id} title={view.title} />,
  };
  return <Workspace p={view} onSend={send} working={working} work={work} actions={actions} />;
}
