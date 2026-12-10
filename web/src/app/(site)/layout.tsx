import { Header } from "@/components/site/Header";
import { Footer } from "@/components/site/Footer";
import "@/components/site/site.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="site">
      <a href="#main" className="skip">Skip to content</a>
      <Header />
      <div id="main">{children}</div>
      <Footer />
    </div>
  );
}
