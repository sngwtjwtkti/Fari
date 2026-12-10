import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], display: "swap" });
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });

export const metadata: Metadata = {
  title: "Fari",
  description: "Describe any physical thing. Fari designs it, tests it in simulation, and has it built and shipped to you.",
  icons: { icon: "/fari-mark.svg" },
};
export const viewport: Viewport = { themeColor: "#edeff2" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${bricolage.variable} ${plex.variable}`}>{children}</body>
    </html>
  );
}
