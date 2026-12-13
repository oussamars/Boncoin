import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
import { DEFAULT_LOCALE, DIRECTION } from "@/lib/i18n";

const bricolage = Bricolage_Grotesque({
  // Google's "latin" subset already covers French (é, è, ç, œ, «», narrow no-break space); latin-ext was 52 KB more
  // on every first visit.
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  display: "swap",
  variable: "--font-bricolage",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Boncoin du Bricolage : maison, déco et électroménager à Agadir (démo)",
    template: "%s · Boncoin du Bricolage (démo)",
  },
  description:
    "Démonstration d'une boutique en ligne pour Boncoin du Bricolage : décoration, maison, cuisine, électroménager, salle de bain, luminaire, jardin et bricolage.",
  // Demo: keep out of search engines until the company validates content.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#173f91",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr-MA" dir={DIRECTION[DEFAULT_LOCALE]} className={bricolage.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
