import { Suspense } from "react";
import { preconnect } from "react-dom";
import { BottomNav } from "@/components/layout/bottom-nav";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { CompareTray } from "@/components/product/compare-tray";
import { StoreBanner } from "@/components/store/store-banner";
import { getCategories, getStore } from "@/lib/catalog/queries";
import { getDictionary } from "@/lib/i18n";

/** Storefront frame (header, store banner, footer, compare tray, bottom nav). The admin has its own. */
export async function ShopChrome({ children }: { children: React.ReactNode }) {
  // Product and editorial photos come from the Unsplash CDN: open the connection early.
  preconnect("https://images.unsplash.com");
  const [categories, store] = await Promise.all([getCategories(), getStore()]);
  return (
    <>
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-(--radius-control) focus:bg-yellow focus:px-4 focus:py-3 focus:font-semibold focus:text-ink"
      >
        {getDictionary().chrome.skipLink}
      </a>
      <SiteHeader categories={categories} />
      <Suspense fallback={null}>
        <StoreBanner />
      </Suspense>
      <main id="contenu">{children}</main>
      <SiteFooter categories={categories} store={store} />
      <Suspense fallback={null}>
        <CompareTray />
      </Suspense>
      <BottomNav categories={categories.map(({ slug, name, isPro, productCount, children }) => ({ slug, name, isPro, productCount, children }))} />
    </>
  );
}
