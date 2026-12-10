import Image from "next/image";
import Link from "next/link";
import { Mark } from "@/components/Logo";
import { PromptBox, IdeaButton } from "@/components/landing/PromptBox";
import { Specimen } from "@/components/landing/Specimen";
import { DeskRun } from "@/components/landing/DeskRun";
import { Explorer } from "@/components/landing/Explorer";
import { Pipeline } from "@/components/landing/Pipeline";
import { Band, Faq, PostCard } from "@/components/site/blocks";
import { RUNS } from "@/lib/runs";
import { POSTS } from "@/lib/content/blog";
import { HELP } from "@/lib/content/help";
import { PLANS } from "@/lib/content/plans";
import { ALL_IDEAS } from "@/lib/content/ideas";
import "./landing.css";

const IDEAS = [
  { img: "/ideas/feeder.webp", text: "A cat feeder that only opens for the cat whose turn it is", alt: "A white and cobalt cat feeder with two lidded steel bowls and a small camera" },
  { img: "/ideas/sign.webp", text: "A door sign that shows if I'm in a meeting and lasts months per charge", alt: "A slim white e-paper sign on a wall showing a black circle" },
  { img: "/ideas/lamp.webp", text: "A bedside lamp that wakes my kid with a sunrise at 7", alt: "A glowing pebble-shaped lamp on a cobalt base" },
];

const TRY = ["A bike light that brightens when I brake", "A coffee scale that tells me when to stop pouring", "A night light that turns green when it's okay to get up"];

const KIT = [
  { name: "3D models", files: "STEP and STL", text: "Every custom part, modelled to real dimensions and ready to print, mould or machine." },
  { name: "Circuit", files: "Schematic and netlist", text: "Real components wired together and checked against their datasheets." },
  { name: "Firmware", files: "Source and binary", text: "The code that runs your thing, tested against a simulated version of its world." },
  { name: "Parts list", files: "Live prices", text: "Every bought part, with the supplier, the part number and today's price." },
  { name: "Test report", files: "Every check", text: "Strength, fit, power, behaviour and manufacturability, with the numbers behind each." },
  { name: "Renders", files: "Images and 3D view", text: "See it from every side and take it apart in your browser before it exists." },
  { name: "Build sheet", files: "Assembly steps", text: "How it goes together, in order, for you or for a factory." },
  { name: "The thing", files: "Shipped to you", text: "Order it and Fari has it made and delivered, at the price on the sheet." },
];

const WAYS = [
  ["Who you need", "An industrial designer, an electrical engineer, a firmware developer and a prototype shop", "You, describing it"],
  ["Before your first design", "Weeks of briefs, quotes and calls", "Minutes for a concept, hours for a full design"],
  ["What you pay up front", "Design fees before you know it works", "Free to explore; plans from $29 a month"],
  ["How you know it works", "Build a prototype, find the problem, pay to fix it", "Every check is run and shown before you pay to make it"],
  ["Changing your mind", "A new round of fees and weeks", "Say what to change; every check runs again"],
  ["Getting it made", "Find a factory, send files, chase quotes", "Order it; the price on the sheet is the price you pay"],
];

export default function Home() {
  return (
    <main className="home">
      {/* ── Hero: the lab ─────────────────────────────── */}
      <section className="hero" id="top">
        <div className="hero-grid wrap">
          <div className="hero-copy">
            <h1 className="display hero-title">What should<br />exist?</h1>
            <p className="hero-lede">Describe any physical thing. Fari designs it, proves it works in simulation, and has it made for you.</p>
            <PromptBox />
            <div className="try">
              <span>Try</span>
              {TRY.map((t) => <IdeaButton key={t} text={t} className="try-chip">{t}</IdeaButton>)}
            </div>
          </div>
          <Specimen />
        </div>
      </section>

      {/* ── Pipeline: what happens after "Make it" ─────── */}
      <section className="pipeline" aria-labelledby="pipe-title">
        <div className="wrap">
          <div className="pipe-head">
            <h2 id="pipe-title" className="display-n">What happens after you press <em>Make it</em></h2>
            <p>Six stages, the way a hardware team works, shown with Sunseeker&apos;s real numbers.</p>
          </div>
          <Pipeline />
        </div>
      </section>

      {/* ── How it works: a real sequence, so it is numbered ── */}
      <section className="how wrap" id="how" aria-labelledby="how-title">
        <div className="section-head">
          <h2 id="how-title" className="display sec-title">One sentence in.<br />A real thing out.</h2>
          <p>No drawings, no engineering background, no factory contacts. You talk; Fari does the engineering and shows its work.</p>
        </div>

        <ol className="steps">
          <li className="step step-say">
            <span className="step-n num">1</span>
            <h3>You describe it</h3>
            <p>Plain words. Fari asks only what it can&apos;t sensibly assume, and says what it assumed.</p>
            <div className="bubble">A self-driving plant pot that drives to the sunniest spot on my desk, waters the plant when the soil is dry, and never falls off<span className="caret" aria-hidden="true" /></div>
          </li>

          <li className="step step-design">
            <span className="step-n num">2</span>
            <h3>Fari designs it</h3>
            <p>Real CAD, real circuits, real firmware, from parts you can actually buy.</p>
            <div className="step-img">
              <Image src="/demo/sunseeker_exploded.webp" alt="Sunseeker taken apart: chassis, wheels, battery, pump, water ring and bezel" width={1200} height={900} sizes="(max-width: 900px) 100vw, 55vw" />
              <span className="tag num">16 parts</span>
              <span className="tag tag-b num">3 printed pieces</span>
            </div>
          </li>

          <li className="step step-prove">
            <span className="step-n num">3</span>
            <h3>Fari proves it</h3>
            <p>Every design is tested in simulation, running its own firmware, before you see it.</p>
            <div className="step-run"><DeskRun run={RUNS[2]} duration={5200} loop /></div>
            <dl className="step-stat"><dt>Falls</dt><dd className="num">0 <span>in 1,000 desks</span></dd></dl>
          </li>

          <li className="step step-make">
            <span className="step-n num">4</span>
            <div className="step-copy">
              <h3>You get it made</h3>
              <p>A priced parts list and a build sheet, ready for the factory. Order it, and it is made and shipped to you.</p>
            </div>
            <div className="sheet" aria-label="Build sheet summary for Sunseeker">
              <div className="sheet-head"><Mark size={18} /><span>Build sheet</span><span className="sheet-rev num">Rev C</span></div>
              <dl>
                <div><dt>Parts</dt><dd className="num">16 lines</dd></div>
                <div><dt>Checks passed</dt><dd className="num">8 of 8</dd></div>
                <div><dt>Weight, loaded</dt><dd className="num">1.94 kg</dd></div>
                <div className="sheet-total"><dt>Parts priced so far</dt><dd className="num">$231.84</dd></div>
              </dl>
            </div>
          </li>
        </ol>
      </section>

      {/* ── Explorer ──────────────────────────────────── */}
      <section className="explore-sec sec-white" aria-labelledby="xp-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="xp-title" className="display sec-title">If you can hold it,<br />Fari can make it.</h2>
            <p>Gadgets, helpers, toys and tools, with or without electronics. Pick a corner of your life to see what Fari handles there.</p>
          </div>
          <Explorer />
          <p className="xp-more"><Link href="/explore">See all {ALL_IDEAS.length} ideas</Link> or check <Link href="/legal/acceptable-use">what Fari won&apos;t make</Link>.</p>
        </div>
      </section>

      {/* ── Kit: what you get ─────────────────────────── */}
      <section className="kit sec" aria-labelledby="kit-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="kit-title" className="display sec-title">Everything a hardware<br />team hands over.</h2>
            <p>Not a render and a promise. The same files an engineering team would give you, and they&apos;re yours to keep.</p>
          </div>
          <ol className="kit-grid">
            {KIT.map((k, i) => (
              <li key={k.name} className={i === KIT.length - 1 ? "kit-last" : ""}>
                <span className="kit-files">{k.files}</span>
                <h3>{k.name}</h3>
                <p>{k.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Proof: the memorable part ─────────────────── */}
      <section className="proof" id="proof" aria-labelledby="proof-title">
        <div className="wrap">
          <div className="proof-top">
            <div className="proof-zero">
              <span className="display zero num" aria-hidden="true">0</span>
              <h2 id="proof-title"><span className="sr-only">0 </span>falls in 1,000 random desks</h2>
              <p>Before Sunseeker existed, its real firmware drove a simulated robot across a thousand desks of every size, chasing the sun. It never went over an edge. The closest a wheel came was 4.4 mm.</p>
            </div>
            <div className="runs" role="group" aria-label="Eight of the thousand simulated runs">
              {RUNS.slice(0, 8).map((r, i) => (
                <figure key={r.seed} className="run">
                  <DeskRun run={r} delay={i * 180} duration={3600 + (i % 3) * 700} />
                  <figcaption className="num">{Math.round(r.w * 100)} × {Math.round(r.h * 100)} cm</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <p className="runs-note">Eight of the thousand runs, as recorded. Yellow is where the sun lands; the line is the path the robot took.</p>

          <ul className="gauges">
            <li className="gauge">
              <span className="g-label">Strength</span>
              <span className="g-value display-n num">32.9<small>× safety factor</small></span>
              <span className="g-bar" aria-hidden="true"><i style={{ width: "100%" }} /><b style={{ left: "6.1%" }} /></span>
              <span className="g-note">Needs 2×. Tested at 3× a full tank and plant.</span>
            </li>
            <li className="gauge">
              <span className="g-label">Battery</span>
              <span className="g-value display-n num">44.9<small>days per charge, average</small></span>
              <span className="g-range" aria-hidden="true"><i style={{ left: "28.5%", right: "0%" }} /><b style={{ left: "74.8%" }} /></span>
              <span className="g-note num">Shortest 17.1 days, longest 60+ over 100 desks.</span>
            </li>
            <li className="gauge">
              <span className="g-label">Sunlight</span>
              <span className="g-ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" /><circle cx="18" cy="18" r="15.9" className="on" strokeDasharray="90 100" /></svg></span>
              <span className="g-value display-n num">90%<small>of the day in good light</small></span>
              <span className="g-note">500 full days, sun moving.</span>
            </li>
            <li className="gauge">
              <span className="g-label">Asleep</span>
              <span className="g-value display-n num">136<small>µA between checks</small></span>
              <span className="g-note">Seven electrical design rules, all passing.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* ── Two ways ───────────────────────────────────── */}
      <section className="ways sec sec-white" aria-labelledby="ways-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="ways-title" className="display sec-title">Two ways to make<br />a thing.</h2>
            <p>Making hardware used to mean hiring a team before you knew whether the idea worked. Now it starts with a sentence.</p>
          </div>
          <div className="ways-table" role="table" aria-label="The usual way compared with Fari">
            <div className="ways-row ways-headrow" role="row">
              <span role="columnheader"><span className="sr-only">Step</span></span>
              <span role="columnheader">The usual way</span>
              <span role="columnheader" className="ways-fari"><Mark size={18} tone="white" /> With Fari</span>
            </div>
            {WAYS.map(([k, a, b]) => (
              <div key={k} className="ways-row" role="row">
                <span role="rowheader">{k}</span>
                <span role="cell">{a}</span>
                <span role="cell" className="ways-fari">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Ideas ─────────────────────────────────────── */}
      <section className="ideas wrap" aria-labelledby="ideas-title">
        <div className="section-head">
          <h2 id="ideas-title" className="display sec-title">Start from<br />something.</h2>
          <p>Pick an idea to drop it into the box, then make it yours. Or write your own; there is no list of allowed things.</p>
        </div>
        <div className="idea-grid">
          <Link href="/make/demo" className="idea idea-made">
            <Image src="/demo/sunseeker_desk.webp" alt="Sunseeker on a wooden desk by a window" width={1400} height={1050} sizes="(max-width: 900px) 100vw, 58vw" />
            <span className="idea-badge">Made on Fari</span>
            <span className="idea-text"><strong>Sunseeker</strong>A plant pot that drives itself into the sun and waters the plant</span>
          </Link>
          {IDEAS.map((i) => (
            <IdeaButton key={i.img} text={i.text} className="idea">
              <Image src={i.img} alt={i.alt} width={1400} height={788} sizes="(max-width: 900px) 100vw, 40vw" />
              <span className="idea-text">{i.text}<span className="idea-use">Use this idea</span></span>
            </IdeaButton>
          ))}
        </div>
      </section>

      {/* ── Pricing teaser ──────────────────────────────── */}
      <section className="tease sec" aria-labelledby="price-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="price-title" className="display sec-title">Free to dream.<br />Cheap to prove.</h2>
            <p>Explore as many ideas as you like for free. Pay for full, tested designs only when you want them.</p>
          </div>
          <div className="tease-grid">
            {PLANS.slice(0, 3).map((p) => (
              <Link key={p.id} href="/pricing" className={`tease-card${p.featured ? " tease-hot" : ""}`}>
                <span className="tease-name">{p.name}</span>
                <span className="tease-price display num">${p.price}<small>{p.price ? "/month" : ""}</small></span>
                <span className="tease-designs">{p.designs}</span>
                <span className="tease-pitch">{p.pitch}</span>
              </Link>
            ))}
          </div>
          <p className="tease-more"><Link href="/pricing">Compare every plan</Link>. Making your thing is priced per order, shown before you pay.</p>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────── */}
      <section className="sec sec-dark" aria-labelledby="faq-title">
        <div className="wrap faq-wrap">
          <div>
            <h2 id="faq-title" className="display sec-title">Questions,<br />answered.</h2>
            <p className="faq-side">Can&apos;t find yours? The <Link href="/help">help center</Link> has more, or <Link href="/contact">talk to a person</Link>.</p>
          </div>
          <Faq items={[HELP[0].items[0], HELP[1].items[0], HELP[1].items[1], HELP[2].items[0], HELP[4].items[0], HELP[0].items[3]]} open={1} />
        </div>
      </section>

      {/* ── Blog ──────────────────────────────────────── */}
      <section className="sec" aria-labelledby="blog-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="blog-title" className="display sec-title">From the<br />workbench.</h2>
            <p>How things get designed, proven and made. <Link href="/blog" className="inline-link">Read the blog</Link></p>
          </div>
          <div className="posts">{POSTS.slice(0, 3).map((p, i) => <PostCard key={p.slug} post={p} i={i} />)}</div>
        </div>
      </section>

      <Band title={<>Describe<br />it once.</>} text="One sentence is enough. Fari takes it from there, and shows its work." />
    </main>
  );
}
