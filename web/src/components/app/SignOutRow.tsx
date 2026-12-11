"use client";
import { resetAnalytics } from "@/lib/track";

export function SignOutRow({ icon }: { icon: React.ReactNode }) {
  return (
    <form action="/auth/signout" method="post" onSubmit={() => resetAnalytics()}>
      <button type="submit" className="row"><span className="row-icon">{icon}</span><span className="row-label">Sign out</span></button>
    </form>
  );
}
