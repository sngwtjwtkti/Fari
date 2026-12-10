import { Suspense } from "react";
import Link from "next/link";
import { PageHero } from "@/components/site/blocks";
import { ContactForm } from "./ContactForm";

export const metadata = { title: "Contact", description: "Talk to a person at Fari about support, orders, press, partnerships or legal questions." };

const ROUTES = [
  ["Help with a design", "Most answers are in the help center.", "/help"],
  ["A problem with an order", "Choose Orders below and include your order details.", "/contact?topic=orders"],
  ["Press", "Interviews, images and facts about Fari.", "/contact?topic=press"],
  ["Partnerships", "Factories, suppliers and companies who want to build with us.", "/contact?topic=partnerships"],
];

export default function Contact() {
  return (
    <main>
      <PageHero title={<>Talk to{" "}<br />a person.</>} lede="We read every message and usually reply within two business days." />
      <section className="sec-tight">
        <div className="wrap contact">
          <Suspense><ContactForm /></Suspense>
          <aside className="contact-side">
            {ROUTES.map(([t, d, h]) => <Link key={t} href={h} className="route"><strong>{t}</strong><span>{d}</span></Link>)}
            <p className="contact-co">Doorstep Labs LLC{" "}<br />Montana, USA</p>
          </aside>
        </div>
      </section>
    </main>
  );
}
