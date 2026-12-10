import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://fari.david054401.workers.dev"),
  title: { default: "Fari: describe it, and it gets made", template: "%s | Fari" },
  openGraph: { siteName: "Fari", type: "website", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  description: "Describe any physical thing. Fari designs it, tests it in simulation, and has it built and shipped to you.",
  icons: { icon: "/fari-mark.svg" },
};
export const viewport: Viewport = { themeColor: "#0a1230" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${archivo.variable} ${plex.variable}`}>{children}</body>
    </html>
  );
}
