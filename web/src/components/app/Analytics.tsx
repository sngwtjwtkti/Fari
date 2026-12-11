"use client";
import { useEffect } from "react";
import { identify } from "@/lib/track";

export function Analytics({ id, email, name, plan }: { id: string; email: string; name: string; plan: string }) {
  useEffect(() => { identify(id, { email, name, plan }); }, [id, email, name, plan]);
  return null;
}
