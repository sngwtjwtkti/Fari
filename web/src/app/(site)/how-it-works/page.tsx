import Image from "next/image";
import Link from "next/link";
import { Band, PageHero } from "@/components/site/blocks";
import { Drawing } from "@/components/site/Drawing";
import { DeskRun } from "@/components/landing/DeskRun";
import { RUNS } from "@/lib/runs";

export const metadata = { title: "How it works", description: "From one sentence to a tested design you can have made: how Fari describes, designs, proves and makes physical things." };

const STAGES = [
  { n: "01", title: "You describe it", time: "A minute", cost: "Free",
    text: "Write what you want in plain words, the way you'd explain it to a friend. Fari comes back with a concept: what it would make, how it would work, what it assumed, and a price range. If an assumption is wrong, say so.",
    get: ["A plan in plain language", "Every assumption, listed", "A price range before you commit"] },
  { n: "02", title: "Fari designs it", time: "Usually under a few hours", cost: "One design from your plan",
    text: "Fari does what a hardware team does. It models every part in real CAD, picks components you can buy today, draws the circuit, and writes the firmware for that exact circuit. Every choice comes with a reason.",
    get: ["3D models of every part", "A circuit from real, in-stock parts", "Firmware written for your thing", "A parts list with live prices"] },
  { n: "03", title: "Fari proves it", time: "Part of the design", cost: "Included",
    text: "Before you see the design, Fari tests it: strength, fit, power, the real firmware in a simulated world, and every rule you gave it. If anything fails, Fari fixes the design and runs every check again. You only ever see designs that passed.",
    get: ["Every check, with its numbers", "Your 'must never' rules, tested", "A plain-language verdict"] },
  { n: "04", title: "You get it made", time: "Shown before you order", cost: "One price per order",
    text: "Order one, or a hundred. Fari sources the parts, has the custom pieces made, assembles it and ships it to you. The price and the estimated ship date on your build sheet are what you get. Or download the files and have it made anywhere.",
    get: ["One total price, shipping included", "Updates from production to your door", "Files you can take to any factory"] },
];

const TESTS = [
  ["Strength", "Will every part hold up under the heaviest realistic load?", "Finite-element analysis on every load-bearing part", "Safety factor of at least 2×"],
  ["Fit", "Do all the parts go together, with room for screws, wires and hands?", "Full assembly collision check", "Zero overlaps"],
  ["Stability", "Will it stay upright and stay put?", "Tipping and slipping in its worst position", "No tip, no slide"],
  ["Electrical", "Is every part used within its datasheet limits?", "Design-rule check of the whole circuit", "Every rule passes"],
  ["Power", "How long will it really run between charges?", "Current drawn in every state, over real days", "Meets the life you asked for"],
  ["Firmware", "Does the code that will ship do the right thing?", "Real firmware run against a simulated world", "Every behaviour passes"],
  ["Your rules", "Does it keep the promises you asked for?", "Hundreds to thousands of randomised situations", "Zero failures"],
  ["Making", "Can a factory actually make each part this way?", "Process rules for printing, moulding and metal", "Every part makeable"],
];

export default function HowItWorks() {
  return (
    <main>
      <PageHero title={<>From a sentence to a thing in your hands.</>}
        lede="Four stages, the same ones a hardware team works through. Fari does the engineering, runs every test, and shows you its work at each step.">
        <div className="phero-actions"><Link href="/signup" className="btn btn-light">Start making</Link><Link href="/make/demo" className="btn btn-ghost">Open the example project</Link></div>
      </PageHero>

      <section className="sec">
        <div className="wrap stages">
          {STAGES.map((s, i) => (
            <article key={s.n} className="stage">
              <div className="stage-copy">
                <span className="stage-n num">{s.n}</span>
                <h2 className="display">{s.title}</h2>
                <p>{s.text}</p>
                <dl className="stage-chips"><div><dt>How long</dt><dd>{s.time}</dd></div><div><dt>Cost</dt><dd>{s.cost}</dd></div></dl>
              </div>
              <div className={`stage-art stage-art-${i}`}>
                {i === 0 && <div className="bubble-big">A night light that turns green when it&apos;s okay to get up, and stays dim enough to sleep by<span className="caret" aria-hidden="true" /></div>}
                {i === 1 && <Image src="/demo/sunseeker_exploded.webp" alt="Sunseeker taken apart into its parts" width={1200} height={900} sizes="(max-width: 900px) 100vw, 50vw" />}
                {i === 2 && <div className="stage-run"><DeskRun run={RUNS[4]} duration={5200} loop /><p>One of Sunseeker&apos;s 1,000 simulated desks. Zero falls.</p></div>}
                {i === 3 && <Drawing kind="kids" className="stage-drw" />}
                <ul className="stage-get">{s.get.map((g) => <li key={g}>{g}</li>)}</ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="sec sec-dark" id="tests">
        <div className="wrap">
          <div className="section-head">
            <h2 className="display sec-title">The checks every<br />design must pass.</h2>
            <p>If any check fails, the design goes back for changes and every check runs again. You see the results, with the numbers.</p>
          </div>
          <div className="tests" role="table" aria-label="Fari's design checks">
            <div className="tests-row tests-head" role="row"><span role="columnheader">Check</span><span role="columnheader">The question</span><span role="columnheader">How Fari tests it</span><span role="columnheader">To pass</span></div>
            {TESTS.map(([a, b, c, d]) => (
              <div key={a} className="tests-row" role="row"><span role="rowheader">{a}</span><span role="cell">{b}</span><span role="cell">{c}</span><span role="cell" className="tests-bar">{d}</span></div>
            ))}
          </div>
          <p className="tests-note">Simulation catches most problems before anything is made. Your first real unit is still the final check, so we suggest ordering one before ordering many. <Link href="/blog/how-fari-proves-a-design">How Fari proves a design</Link></p>
        </div>
      </section>

      <section className="sec-tight">
        <div className="wrap limits">
          <div>
            <h2 className="display-n">What Fari won&apos;t make</h2>
            <p>Weapons, medical devices, safety-critical gear, covert surveillance and high-voltage systems are off the list. Fari will tell you if an idea is close to the line and suggest a safer version.</p>
          </div>
          <Link href="/legal/acceptable-use" className="btn btn-ink">Read the safety rules</Link>
        </div>
      </section>

      <Band title={<>Try it with<br />one sentence.</>} text="Concepts are free. You'll see what Fari would make before you spend anything." />
    </main>
  );
}
