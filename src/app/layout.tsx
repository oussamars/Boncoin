import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { preconnect } from "react-dom";
import { Bricolage_Grotesque } from "next/font/google";
import { BottomNav } from "@/components/layout/bottom-nav";
import { CompareTray } from "@/components/product/compare-tray";
import { StoreBanner } from "@/components/store/store-banner";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getCategories, getStore } from "@/lib/catalog/queries";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  axes: ["opsz", "wdth"],
  display: "swap",
  variable: "--font-bricolage",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Boncoin du Bricolage : maison, déco et électroménager à Agadir (démo)",
    template: "%s · Boncoin du Bricolage (démo)",
  },
  description:
    "Démonstration d'une boutique en ligne pour Boncoin du Bricolage : décoration, maison, cuisine, électroménager, salle de bain, luminaire, jardin et bricolage.",
  // Demo: keep out of search engines until the company validates content.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#173f91",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Product and editorial photos come from the Unsplash CDN: open the connection early.
  preconnect("https://images.unsplash.com");
  const [categories, store] = await Promise.all([getCategories(), getStore()]);
  return (
    <html lang="fr-MA" className={bricolage.variable}>
      <body className="min-h-dvh">
        <a
          href="#contenu"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-(--radius-control) focus:bg-yellow focus:px-4 focus:py-3 focus:font-semibold focus:text-ink"
        >
          Aller au contenu
        </a>
        <SiteHeader categories={categories} />
        <Suspense fallback={null}>
          <StoreBanner />
        </Suspense>
        <main id="contenu">{children}</main>
        <SiteFooter categories={categories} store={store} />
        <CompareTray />
        <BottomNav categories={categories.map(({ slug, name, isPro, productCount, children }) => ({ slug, name, isPro, productCount, children }))} />
      </body>
    </html>
  );
}
