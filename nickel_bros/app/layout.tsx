import type { Metadata } from "next";
import { Inter, Libre_Franklin } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";
import { AuthProvider } from "@/lib/auth";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const libreFranklin = Libre_Franklin({
  variable: "--font-franklin",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
});

/**
 * IvyPresto Text carries the page titles. Only the Bold cut was supplied, so
 * the face is declared at 700 and headings are pinned to 700 — asking for 800
 * would make the browser fake the weight, and smeared synthetic bold ruins a
 * high-contrast serif faster than anything else.
 */
const ivyPresto = localFont({
  src: "./fonts/IvyPrestoText-Bold.woff2",
  variable: "--font-ivypresto",
  weight: "700",
  style: "normal",
  display: "swap",
  // Georgia is the closest widely-installed serif; matching it here keeps the
  // swap from shifting layout while the face loads.
  fallback: ["Georgia", "Times New Roman", "serif"],
});

export const metadata: Metadata = {
  title: "Nickel Bros",
  description: "Nickel Bros Application",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${libreFranklin.variable} ${ivyPresto.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-white text-slate-900 font-sans">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
