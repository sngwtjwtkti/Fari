import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Band, PageHero } from "@/components/site/blocks";
import { ALL_IDEAS, CATEGORIES } from "@/lib/content/ideas";
import { ExploreGrid } from "./ExploreGrid";

export const metadata = { title: "Explore ideas", description: "Ideas to start from, for pets, home, desk, kids, garden, kitchen, outdoors and wearables. Pick one and make it yours." };

export default function Explore() {
  return (
    <main>
      <PageHero title={<>Start from<br />something.</>} lede={`${ALL_IDEAS.length} ideas across ${CATEGORIES.length} corners of everyday life. Pick one to drop it into Fari, then change anything you like. Or ignore them all and write your own.`} />
      <section className="sec-tight">
        <div className="wrap">
          <Link href="/make/demo" className="feature">
            <div className="feature-img"><Image src="/demo/sunseeker_desk.webp" alt="Sunseeker on a wooden desk by a window" width={1400} height={1050} sizes="(max-width: 900px) 100vw, 50vw" /></div>
            <div className="feature-copy">
              <span className="feature-tag">Example project</span>
              <h2 className="display">Sunseeker</h2>
              <p>A plant pot that drives itself into the sun and waters the plant. Open the whole project: the chat, the 3D model, every test and the build sheet.</p>
              <dl className="feature-stats">
                <div><dt>Checks passed</dt><dd className="num">8 of 8</dd></div>
                <div><dt>Falls</dt><dd className="num">0 in 1,000</dd></div>
                <div><dt>Parts</dt><dd className="num">$231.84</dd></div>
              </dl>
              <span className="btn btn-ink">Open the project</span>
            </div>
          </Link>
          <Suspense><ExploreGrid /></Suspense>
        </div>
      </section>
      <Band title={<>Have your<br />own idea?</>} text="There's no list of allowed things. If you can describe it, Fari can start on it." />
    </main>
  );
}
