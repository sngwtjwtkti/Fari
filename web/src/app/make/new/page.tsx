"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mark } from "@/components/Logo";

// After signing in, picks up the idea typed on the home page and starts the project.
export default function NewProject() {
  const router = useRouter();
  const [msg, setMsg] = useState("Starting your project…");
  useEffect(() => {
    const brief = sessionStorage.getItem("fari:brief");
    if (!brief) { router.replace("/"); return; }
    fetch("/api/projects", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief }) })
      .then((r) => r.ok ? r.json() : Promise.reject())
      .then(({ id }) => { sessionStorage.removeItem("fari:brief"); router.replace(`/make/${id}`); })
      .catch(() => setMsg("Couldn't start your project. Reload this page to try again; your idea is saved."));
  }, [router]);
  return <main style={{ minHeight: "100dvh", display: "grid", placeContent: "center", justifyItems: "center", gap: 16, color: "var(--steel)" }}><Mark size={40} /><p role="status">{msg}</p></main>;
}
