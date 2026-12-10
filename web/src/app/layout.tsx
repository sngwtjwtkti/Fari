import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import { AuthSheet } from "@/components/auth/AuthSheet";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display", subsets: ["latin"], axes: ["opsz", "wdth"], display: "swap" });
const body = Figtree({ variable: "--font-body", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://fari.david054401.workers.dev"),
  title: { default: "Fari: describe it, and it gets made", template: "%s | Fari" },
  openGraph: { siteName: "Fari", type: "website", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  description: "Describe any physical thing. Fari designs it, tests it in simulation, and has it built and shipped to you.",
  icons: { icon: "/fari-mark.svg" },
};
export const viewport: Viewport = { themeColor: "#faf8ff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable}`}>{children}<AuthSheet /></body>
    </html>
  );
}
