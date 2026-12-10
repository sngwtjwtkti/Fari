import Link from "next/link";
import { Logo } from "@/components/Logo";
import { CATEGORIES } from "@/lib/content/ideas";
import { Newsletter } from "./Newsletter";

const COLS = [
  { title: "Product", links: [["How it works", "/how-it-works"], ["Testing and proof", "/how-it-works#tests"], ["Pricing", "/pricing"], ["Example project", "/make/demo"], ["Changelog", "/changelog"]] },
  { title: "Make", links: CATEGORIES.slice(0, 6).map((c) => [c.name, `/explore?c=${c.slug}`]) },
  { title: "Resources", links: [["Blog", "/blog"], ["Help center", "/help"], ["Describing your idea", "/blog/how-to-describe-your-idea"], ["Safety rules", "/legal/acceptable-use"]] },
  { title: "Company", links: [["About", "/about"], ["Contact", "/contact"], ["Press", "/contact?topic=press"], ["Partnerships", "/contact?topic=partnerships"]] },
  { title: "Legal", links: [["Terms of Service", "/legal/terms"], ["Privacy Policy", "/legal/privacy"], ["Cookie Policy", "/legal/cookies"], ["Orders and returns", "/legal/orders"]] },
];

export function Footer() {
  return (
    <footer className="ftr">
      <div className="ftr-in">
        <div className="ftr-top">
          <div className="ftr-brand">
            <Logo size={30} tone="light" />
            <p>Describe any physical thing. Fari designs it, proves it works, and has it made.</p>
          </div>
          <Newsletter />
        </div>
        <nav className="ftr-cols" aria-label="Footer">
          {COLS.map((c) => (
            <div key={c.title}>
              <h2>{c.title}</h2>
              <ul>{c.links.map(([l, h]) => <li key={h}><Link href={h}>{l}</Link></li>)}</ul>
            </div>
          ))}
        </nav>
        <div className="ftr-word display" aria-hidden="true">fari</div>
        <div className="ftr-bottom">
          <p>© {new Date().getFullYear()} Doorstep Labs LLC. All rights reserved.</p>
          <p>Fari is a product of Doorstep Labs LLC, a Montana company.</p>
        </div>
      </div>
    </footer>
  );
}
