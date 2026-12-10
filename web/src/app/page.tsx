import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";
import { PromptBox } from "@/components/landing/PromptBox";
import { sunseeker } from "@/lib/demo";
import "./landing.css";

const STEPS = [
  { t: "Describe it", d: "In your own words. Fari asks only what it can't sensibly decide for you." },
  { t: "See it", d: "A concept and a price range in seconds, then the real 3D design. Change anything by saying so." },
  { t: "Proof", d: "Before you pay, every design is tested in simulation: thousands of runs, strength, fit, battery, firmware." },
  { t: "Hold it", d: "Parts are bought, bodies printed or machined, and the whole thing assembled and shipped to your door." },
];

export default function Home() {
  const proof = sunseeker.checks.slice(0, 4);
  return (
    <div className="landing">
      <header className="top">
        <Link href="/" aria-label="Fari home"><Logo size={28} /></Link>
        <nav className="top-nav">
          <Link href="/make/demo" className="btn btn-quiet">See a finished project</Link>
          <Link href="/signin" className="btn btn-primary">Sign in</Link>
        </nav>
      </header>

      <main>
        <section className="hero">
          <h1 className="display hero-h">What should exist?</h1>
          <p className="hero-sub">Describe a thing you wish you could buy. Fari designs it, proves it works, and has it made for you.</p>
          <PromptBox />
        </section>

        <section className="steps" aria-labelledby="how">
          <h2 id="how" className="display section-h">From a sentence to a box at your door</h2>
          <ol className="steps-list">
            {STEPS.map((s, i) => (
              <li key={s.t}>
                <span className="step-n num">{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="case" aria-labelledby="case-h">
          <div className="case-img">
            <Image src={sunseeker.images[0].src} alt={sunseeker.images[0].alt} width={1400} height={1050} priority sizes="(max-width: 900px) 100vw, 56vw" />
          </div>
          <div className="case-body">
            <p className="case-quote">“{sunseeker.brief}”</p>
            <h2 id="case-h" className="display case-h">Sunseeker, designed and proven by Fari</h2>
            <dl className="case-proof">
              {proof.map((c) => (
                <div key={c.name}>
                  <dt>{c.name}</dt>
                  <dd className="num">{c.result}</dd>
                </div>
              ))}
            </dl>
            <Link href="/make/demo" className="btn btn-primary">Open the project</Link>
          </div>
        </section>
      </main>

      <footer className="foot">
        <Logo size={20} />
        <span>Doorstep Labs LLC</span>
      </footer>
    </div>
  );
}
