import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

// next/font downloads fonts at build time and serves them from our own domain:
// no layout shift, no request to Google from the visitor's browser.
const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
// Display serif, used sparingly for accent words in headings (class: font-display)
const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

// `template` lets each page set just "Glow Studio" and get "Glow Studio · Bookly".
export const metadata: Metadata = {
  title: { default: "Bookly — Book local beauty & wellness", template: "%s · Bookly" },
  description:
    "Discover salons, barbers, spas and clinics near you and book an appointment in seconds.",
};

// The root layout wraps every page. It stays mounted while you navigate,
// so the header/footer never re-render or lose state between pages.
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
