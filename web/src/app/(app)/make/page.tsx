import { getMe } from "@/lib/me";
import { HomeComposer } from "@/components/app/HomeComposer";

export const metadata = { title: "Home" };

export default async function Home({ searchParams }: { searchParams: Promise<{ paid?: string }> }) {
  const me = (await getMe())!;
  const { paid } = await searchParams;
  return (
    <main className="home">
      {paid && <p className="ap-banner">Payment received. Your plan is active.</p>}
      <HomeComposer name={me.name} />
    </main>
  );
}
