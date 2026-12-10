import Link from "next/link";
import { Band, PageHero } from "@/components/site/blocks";

export const metadata = { title: "About", description: "Why Fari exists, what it believes, and who makes it." };

const BELIEFS = [
  ["Show the work", "Every design comes with its reasons and its test results. You should never have to take a design on trust."],
  ["Nothing unproven ships", "If a design fails a check, you don't see it. Fari fixes it and tests it again first."],
  ["Price before you pay", "You see what a design costs to make, and exactly what an order costs, before you spend anything."],
  ["Your design is yours", "The files, the firmware and the idea belong to you. Take them anywhere."],
];

export default function About() {
  return (
    <main>
      <PageHero title={<>Making things should be as easy as imagining them.</>} lede="Fari exists so that anyone with an idea for a physical thing can have it designed, proven and made, without first hiring a team." />
      <section className="sec">
        <div className="wrap about">
          <h2 className="display sec-title">Why we built it</h2>
          <div className="prose about-prose">
            <p>Most good ideas for physical things never get made. Not because they&apos;re bad, but because the path from idea to object runs through a designer, an engineer, a firmware developer, a prototype shop and a factory, each with their own fees and timelines. By the time you know whether an idea works, you&apos;ve spent months and a lot of money.</p>
            <p>Software got easier to make years ago. Hardware didn&apos;t. Fari is our attempt to change that: you describe the thing, and Fari does the engineering a hardware team would do, including the part most people skip, which is proving the design works before anyone builds it.</p>
            <p>We started with Sunseeker, a plant pot that drives itself into the sun. It was a deliberately awkward test: it moves, it carries water, it runs on a battery, and it must never fall off the desk. Fari designed it, ran its firmware across a thousand simulated desks, and priced every part. That&apos;s the bar for everything Fari makes.</p>
          </div>
        </div>
      </section>
      <section className="sec sec-dark">
        <div className="wrap">
          <div className="section-head"><h2 className="display sec-title">What we{" "}<br />believe.</h2><p>Four rules every design on Fari follows.</p></div>
          <div className="beliefs">{BELIEFS.map(([t, d], i) => <div key={t} className="belief"><span className="num">{String(i + 1).padStart(2, "0")}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap company">
          <div>
            <h2 className="display-n">The company</h2>
            <p>Fari is made by Doorstep Labs LLC, a small, independent company registered in Montana, USA. We build the product, run the design engine and work with manufacturing partners to make what you design.</p>
          </div>
          <dl className="facts">
            <div><dt>Company</dt><dd>Doorstep Labs LLC</dd></div>
            <div><dt>Registered in</dt><dd>Montana, USA</dd></div>
            <div><dt>Product</dt><dd>Fari</dd></div>
            <div><dt>Get in touch</dt><dd><Link href="/contact">Contact us</Link></dd></div>
          </dl>
        </div>
      </section>
      <Band title={<>Make the{" "}<br />first one.</>} />
    </main>
  );
}
