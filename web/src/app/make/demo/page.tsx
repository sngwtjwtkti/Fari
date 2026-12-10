import { Workspace } from "@/components/workspace/Workspace";
import { sunseeker } from "@/lib/demo";
export const metadata = { title: "Sunseeker, made with Fari" };
export default function Demo() {
  return <Workspace p={sunseeker} readOnlyNote="This is an example project. Describe your own idea to start one." />;
}
