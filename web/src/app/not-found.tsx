import Link from "next/link";
import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import "@/components/site/site.css";

export default function NotFound() {
  return (
    <div className="site">
      <Header />
      <main className="phero nf">
        <div className="wrap">
          <p className="nf-code display num" aria-hidden="true">404</p>
          <h1 className="display">This page{" "}<br />doesn&apos;t exist yet.</h1>
          <p className="phero-lede">The link may be old, or the page moved. If you were looking for a thing that doesn&apos;t exist yet, you&apos;re in the right place.</p>
          <div className="phero-actions"><Link href="/" className="btn btn-light">Go home</Link><Link href="/help" className="btn btn-ghost">Help center</Link></div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
