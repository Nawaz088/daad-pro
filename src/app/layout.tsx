import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";
import DaadBanner from "@/components/DaadBanner";
import Header from "@/components/Header";
import SiteFooter from "@/components/SiteFooter";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Studienkompass — German study programmes by IELTS score & deadline",
    template: "%s · Studienkompass",
  },
  description:
    "Search 2,500+ German study programmes by IELTS score, language and admission requirements, tuition and semester deadlines. Built on DAAD International Programmes data and refreshed weekly.",
};

export const viewport = {
  themeColor: "#0060af",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={sourceSans.variable}>
      <head>
        <noscript>
          {/* Keep mobile filters usable when JavaScript is disabled. */}
          <style>{`.filter-panel{display:block !important}.filter-toggle{display:none !important}`}</style>
        </noscript>
      </head>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <Header />
        <DaadBanner />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
