import Link from "next/link";
import { PromptBox, IdeaButton } from "@/components/landing/PromptBox";
import { HeroClip } from "@/components/clips/HeroClip";
import { SayClip, SeeClip, GetClip, TriesClip } from "@/components/clips/steps";
import { Drawing, TINT } from "@/components/site/Drawing";
import { Band, Faq, PostCard } from "@/components/site/blocks";
import { POSTS } from "@/lib/content/blog";
import { HELP } from "@/lib/content/help";
import { PLANS } from "@/lib/content/plans";
import { ALL_IDEAS, CATEGORIES } from "@/lib/content/ideas";
import "./home.css";

const TRY = ["A coffee scale that tells me when to stop pouring", "A night light that turns green when it's okay to get up", "A key hook that reminds me if I forgot my keys"];

const DOTS = ["var(--sun)", "var(--pink)", "var(--mint)", "var(--sky)", "var(--lilac)", "var(--orange)"];

const FOR = [
  { kind: "kids", who: "Parents", idea: "A bedside lamp that wakes my kid with a sunrise at 7", span: "wide" },
  { kind: "pets", who: "Pet people", idea: "A cat feeder that only opens for the cat whose turn it is" },
  { kind: "garden", who: "Gardeners", idea: "A solar soil sensor that texts me when the tomatoes need water" },
  { kind: "outdoors", who: "Riders and runners", idea: "A bike rear light that brightens when I brake" },
  { kind: "kitchen", who: "Home cooks", idea: "A coffee scale that tells me when to stop pouring" },
  { kind: "desk", who: "Anyone with a desk", idea: "A door sign that shows if I'm in a meeting and lasts months per charge", span: "wide" },
];

const STEPS = [
  { n: 1, title: "Say it", text: "Describe your thing like you'd tell a friend. One sentence is plenty.", Clip: SayClip },
  { n: 2, title: "See it", text: "Fari designs every part, then tests it until it works. You watch it come together.", Clip: SeeClip },
  { n: 3, title: "Get it", text: "Like it? Order it. Fari has it made and sends it to your door.", Clip: GetClip },
];

const PROOF = [
  { big: "33×", text: "the load it carries, and still holding", note: "Sunseeker's body, with a full tank and plant", color: "var(--sky-w)" },
  { big: "6 wks", text: "between charges, on average", note: "Over 100 different desks, day and night", color: "var(--mint-w)" },
  { big: "8 of 8", text: "checks passed before anyone built it", note: "Falling, sunlight, battery, strength, fit and more", color: "var(--pink-w)" },
];

export default function Home() {
  const half = Math.ceil(ALL_IDEAS.length / 2);
  const rows = [ALL_IDEAS.slice(0, half), ALL_IDEAS.slice(half)];
  return (
    <main className="home">
      {/* Hero */}
      <section className="hero" id="top">
        <div className="hero-grid wrap">
          <div className="hero-copy">
            <h1 className="display hero-title">What should exist?</h1>
            <p className="hero-lede">Tell Fari about a thing you wish you had. It designs it, makes sure it works, and has it made for you. No skills needed, just an idea.</p>
            <PromptBox />
            <div className="try">
              <span>Try</span>
              {TRY.map((t) => <IdeaButton key={t} text={t} className="try-chip">{t}</IdeaButton>)}
            </div>
          </div>
          <HeroClip />
        </div>
      </section>

      {/* Ideas marquee */}
      <section className="ideas-run" aria-label="Ideas you can start from">
        <p className="ideas-run-label">Need a spark? Tap one.</p>
        <div className="marquee">
          {rows.map((row, r) => (
            <div key={r} className={`marquee-row${r ? " rev" : ""}`} style={{ "--dur": `${70 + r * 12}s` } as React.CSSProperties}>
              {[...row, ...row].map((x, i) => (
                <IdeaButton key={i} text={x.text} className="idea-pill"><i style={{ background: DOTS[(i + r * 3) % DOTS.length] }} />{x.text}</IdeaButton>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="sec how" aria-labelledby="how-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="how-title" className="display sec-title">Three steps.{" "}<br />Zero homework.</h2>
            <p>You don&apos;t need to know about circuits, 3D models or factories. That&apos;s Fari&apos;s job. Yours is the idea.</p>
          </div>
          <ol className="how-grid">
            {STEPS.map(({ n, title, text, Clip }) => (
              <li key={n} className="how-card">
                <Clip />
                <div className="how-copy">
                  <span className="how-n">{n}</span>
                  <h3 className="display-n">{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* For anyone */}
      <section className="sec sec-white anyone" aria-labelledby="any-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="any-title" className="display sec-title">Made for anyone{" "}<br />with an idea.</h2>
            <p>Parents, pet lovers, gardeners, cooks, cyclists, people with very specific desks. If it bugs you, Fari can probably fix it.</p>
          </div>
          <div className="any-grid">
            {FOR.map((f) => (
              <IdeaButton key={f.kind} text={f.idea} className={`any-tile${f.span ? " any-wide" : ""}`}>
                <span className="any-art" style={{ background: TINT[f.kind] }}><Drawing kind={f.kind} /></span>
                <span className="any-copy">
                  <span className="any-who">{f.who}</span>
                  <span className="any-idea">&ldquo;{f.idea}&rdquo;</span>
                  <span className="any-go">Make this</span>
                </span>
              </IdeaButton>
            ))}
          </div>
          <p className="more-link"><Link href="/explore">Browse all {ALL_IDEAS.length} ideas in {CATEGORIES.length} categories</Link></p>
        </div>
      </section>

      {/* Proof */}
      <section className="sec proof" aria-labelledby="proof-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="proof-title" className="display sec-title">Tested before{" "}<br />it&apos;s made.</h2>
            <p>Every design is tried out thousands of times in a virtual world before anyone builds it. So the first one you hold just works.</p>
          </div>
          <div className="proof-grid">
            <div className="proof-main">
              <TriesClip />
              <div className="proof-cap">
                <h3 className="display-n">We tried to make Sunseeker fall off a desk. A thousand times.</h3>
                <p>Sunseeker is a plant pot that drives itself into the sun. Before it existed, Fari ran it across 1,000 desks of every size. It never fell once.</p>
                <Link href="/make/demo" className="btn btn-ink btn-s">Open Sunseeker</Link>
              </div>
            </div>
            {PROOF.map((p) => (
              <div key={p.big} className="proof-card" style={{ background: p.color }}>
                <span className="display num">{p.big}</span>
                <strong>{p.text}</strong>
                <small>{p.note}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing teaser */}
      <section className="sec sec-dark tease" aria-labelledby="price-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="price-title" className="display sec-title">Free to dream.{" "}<br />Cheap to make.</h2>
            <p>Play with as many ideas as you like for free. Pay only when you want the full design, or the real thing.</p>
          </div>
          <div className="tease-grid">
            {PLANS.slice(0, 3).map((p, i) => (
              <Link key={p.id} href="/pricing" className={`tease-card${p.featured ? " tease-hot" : ""}`} style={{ "--r": `${(i - 1) * 1.5}deg` } as React.CSSProperties}>
                <span className="tease-name">{p.name}</span>
                <span className="tease-price display num">${p.price}<small>{p.price ? "/month" : ""}</small></span>
                <span className="tease-designs">{p.designs}</span>
                <span className="tease-pitch">{p.pitch}</span>
              </Link>
            ))}
          </div>
          <p className="more-link"><Link href="/pricing">See every plan</Link></p>
        </div>
      </section>

      {/* FAQ */}
      <section className="sec" aria-labelledby="faq-title">
        <div className="wrap faq-wrap">
          <div>
            <h2 id="faq-title" className="display sec-title">Good{" "}<br />questions.</h2>
            <p className="faq-side">More in the <Link href="/help">help center</Link>, or <Link href="/contact">ask a person</Link>.</p>
          </div>
          <Faq items={[HELP[0].items[0], HELP[0].items[1], HELP[1].items[0], HELP[2].items[0], HELP[4].items[0], HELP[0].items[3]]} open={1} />
        </div>
      </section>

      {/* Blog */}
      <section className="sec sec-white" aria-labelledby="blog-title">
        <div className="wrap">
          <div className="section-head">
            <h2 id="blog-title" className="display sec-title">Stories from{" "}<br />the workshop.</h2>
            <p>How things get dreamed up, tested and made. <Link href="/blog" className="inline-link">Read the blog</Link></p>
          </div>
          <div className="posts">{POSTS.slice(0, 3).map((p, i) => <PostCard key={p.slug} post={p} i={i} />)}</div>
        </div>
      </section>

      <div className="band-gap" />
      <Band title={<>Go on,{" "}<br />make a thing.</>} text="One sentence is enough. Fari takes it from there." />
    </main>
  );
}
