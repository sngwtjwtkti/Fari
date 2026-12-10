import Image from "next/image";
import Link from "next/link";
import { Logo, Mark } from "@/components/Logo";
import { PromptBox, IdeaButton } from "@/components/landing/PromptBox";
import { Specimen } from "@/components/landing/Specimen";
import { DeskRun } from "@/components/landing/DeskRun";
import { RUNS } from "@/lib/runs";
import "./landing.css";

const IDEAS = [
  { img: "/ideas/feeder.webp", text: "A cat feeder that only opens for the cat whose turn it is", alt: "A white and cobalt cat feeder with two lidded steel bowls and a small camera" },
  { img: "/ideas/sign.webp", text: "A door sign that shows if I'm in a meeting and lasts months per charge", alt: "A slim white e-paper sign on a wall showing a black circle" },
  { img: "/ideas/lamp.webp", text: "A bedside lamp that wakes my kid with a sunrise at 7", alt: "A glowing pebble-shaped lamp on a cobalt base" },
];

export default function Home() {
  return (
    <main className="home">
      {/* ── Hero: the lab ─────────────────────────────── */}
      <section className="hero" id="top">
        <header className="nav wrap">
          <Link href="/" aria-label="Fari home"><Logo size={26} tone="light" /></Link>
          <nav aria-label="Main">
            <a href="#how">How it works</a>
            <a href="#proof">Proof</a>
            <Link href="/make/demo">Example project</Link>
            <Link href="/signin" className="btn btn-s nav-cta">Sign in</Link>
          </nav>
        </header>

        <div className="hero-grid wrap">
          <div className="hero-copy">
            <h1 className="display hero-title">What should<br />exist?</h1>
            <p className="hero-lede">Describe any physical thing. Fari designs it, proves it works in simulation, and has it made for you.</p>
            <PromptBox />
          </div>
          <Specimen />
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

      {/* ── Close ─────────────────────────────────────── */}
      <section className="close">
        <div className="wrap close-in">
          <h2 className="display close-title">Describe it once.</h2>
          <a href="#top" className="btn btn-cobalt close-btn">Start making<span className="fold-key" aria-hidden="true" /></a>
        </div>
        <footer className="foot wrap">
          <Logo size={20} tone="light" mark="white" />
          <span>Fari is made by Doorstep Labs LLC.</span>
        </footer>
      </section>
    </main>
  );
}
