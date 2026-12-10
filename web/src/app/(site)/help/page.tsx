import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { HelpSearch } from "./HelpSearch";

export const metadata = { title: "Help center", description: "Answers about designing, testing, ordering, billing and ownership on Fari." };

export default function Help() {
  return (
    <main>
      <PageHero title={<>How can we{" "}<br />help?</>} lede="Answers to the questions people ask most. Still stuck? A person will help." />
      <section className="sec-tight">
        <div className="wrap"><HelpSearch /></div>
      </section>
      <section className="sec-tight sec-white">
        <div className="wrap limits">
          <div><h2 className="display-n">Didn&apos;t find your answer?</h2><p>Write to us and a person on the team will reply, usually within two business days.</p></div>
          <Link href="/contact?topic=support" className="btn btn-ink">Contact support</Link>
        </div>
      </section>
    </main>
  );
}
