import { getMe, designsLeft } from "@/lib/me";
import { Home } from "@/components/app/home/Home";
import "@/components/app/home/home.css";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const me = (await getMe())!;
  return <Home name={me.name} left={designsLeft(me)} plan={me.plan} />;
}
