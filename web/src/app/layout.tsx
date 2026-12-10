import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ variable: "--font-archivo", subsets: ["latin"], axes: ["wdth"], display: "swap" });
const plex = IBM_Plex_Sans({ variable: "--font-plex", subsets: ["latin"], weight: ["400", "500", "600", "700"], display: "swap" });

export const metadata: Metadata = {
  title: "Fari",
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
