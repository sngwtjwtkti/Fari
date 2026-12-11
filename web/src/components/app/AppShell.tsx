import { redirect } from "next/navigation";
import { getMe } from "@/lib/me";
import { AppNav } from "./AppNav";
import { Analytics } from "./Analytics";
import "@/components/three/product.css";
import "./shell.css";

export { getMe, designsLeft } from "@/lib/me";
export type { Me } from "@/lib/me";

// The signed-in product: the screen, and a floating dock with Home, Creations and Profile.
export async function AppShell({ children }: { children: React.ReactNode }) {
  const me = await getMe();
  if (!me) redirect("/signin?next=/make");
  return (
    <div className="app">
      <Analytics id={me.id} email={me.email} name={me.name} plan={me.plan} />
      <div className="app-main">{children}</div>
      <AppNav />
    </div>
  );
}
