"use client";
import { openAuth } from "@/lib/authSheet";
// A "start making" button that opens the sign-in sheet instead of leaving the page.
export function StartButton({ className, children, mode = "signup" }: { className?: string; children: React.ReactNode; mode?: "signin" | "signup" }) {
  return <button className={className} onClick={() => openAuth({ mode })}>{children}</button>;
}
