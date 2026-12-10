"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { openAuth } from "@/lib/authSheet";
import { safeNext } from "@/lib/auth";
import { Logo } from "@/components/Logo";
import { Drawing } from "@/components/site/Drawing";
import "./sheet.css";

const FLOAT = ["kids", "pets", "outdoors", "garden", "desk", "kitchen", "home", "wearables"];

// /signin and /signup: a playful backdrop that opens the sign-in sheet straight away.
export function AuthLanding({ mode }: { mode: "signin" | "signup" }) {
  const params = useSearchParams();
  useEffect(() => {
    const next = safeNext(params.get("next"));
    const starting = next.startsWith("/make/new");
    openAuth({
      mode, next, closeTo: "/",
      error: params.get("error") === "link" ? "That sign-in link has expired or was already used. Ask for a new one below." : undefined,
      note: starting ? "Your idea is saved. Sign in and Fari starts on it right away." : undefined,
    });
  }, [mode, params]);
  return (
    <main className="auth-land">
      <Link href="/" className="auth-land-logo" aria-label="Fari home"><Logo size={28} /></Link>
      <div className="auth-land-float" aria-hidden="true">
        {FLOAT.map((k, i) => <span key={k} style={{ "--i": i } as React.CSSProperties}><Drawing kind={k} /></span>)}
      </div>
      <p className="auth-land-again"><button className="btn btn-brand" onClick={() => openAuth({ mode, next: safeNext(params.get("next")), closeTo: "/" })}>{mode === "signin" ? "Sign in" : "Get started"}</button></p>
    </main>
  );
}
