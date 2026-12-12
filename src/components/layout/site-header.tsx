import Link from "next/link";
import type { CategoryData } from "@/lib/catalog/types";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/ui/wordmark";
import { HeaderActions } from "./header-actions";
import { SearchField } from "./search-field";

/** Shorter labels for the desktop nav row only (full names everywhere else). */
const NAV_LABELS: Record<string, string> = {
  "salle-de-bain": "Salle de bain",
  "jardin-exterieur": "Jardin & terrasse",
};

const EDITORIAL = [
  { href: "/pieces", label: "Par pièce" },
  { href: "/nouveautes", label: "Nouveautés" },
  { href: "/promotions", label: "Promotions" },
];

const navLink = "block whitespace-nowrap px-2 py-3 text-[0.875rem] font-medium xl:px-2.5 2xl:px-3 2xl:text-[0.9375rem]";

export function SiteHeader({ categories }: { categories: CategoryData[] }) {
  const home = categories.filter((c) => !c.isPro);
  const pro = categories.filter((c) => c.isPro);
  return (
    <>
      {/* Utility strip: only verified or demo-labelled information. */}
      <aside aria-label="Démonstration et magasin" className="bg-navy text-white">
        <Container className="flex min-h-9 items-center justify-between gap-4 text-[0.8125rem]">
          <p className="flex items-center gap-2">
            <span aria-hidden className="losange text-[0.55rem]" />
            <span>
              <span className="font-semibold">Démonstration</span>
              <span className="max-sm:hidden"> : produits, prix et stocks fictifs</span>
            </span>
          </p>
          <div className="flex items-center gap-5 max-sm:hidden">
            {/* Between lg and xl the category row is full: editorial links move up here. */}
            <ul className="hidden items-center gap-5 lg:flex xl:hidden">
              {EDITORIAL.map((e) => (
                <li key={e.href}>
                  <Link href={e.href} className="underline-offset-4 hover:underline">{e.label}</Link>
                </li>
              ))}
            </ul>
            <Link href="/store" className="underline-offset-4 hover:underline">
              Magasin à Tassila, Agadir
            </Link>
          </div>
        </Container>
      </aside>

      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur-sm supports-[backdrop-filter]:bg-paper/90">
        <Container className="flex items-center gap-4 py-3 lg:gap-8 lg:py-4">
          <Wordmark className="shrink-0" />
          <SearchField className="flex-1 max-lg:hidden lg:max-w-[680px]" id="site-search-desktop" />
          <div className="ml-auto">
            <HeaderActions />
          </div>
        </Container>
        <Container className="pb-3 lg:hidden">
          <SearchField id="site-search-mobile" />
        </Container>

        <nav aria-label="Rayons" className="max-lg:hidden">
          <Container className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <ul className="flex items-center">
              {home.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/categories/${c.slug}`}
                    className={`${navLink} text-ink decoration-2 underline-offset-[10px] hover:underline hover:decoration-yellow`}
                  >
                    {NAV_LABELS[c.slug] ?? c.name}
                  </Link>
                </li>
              ))}
            </ul>
            <span aria-hidden className="mx-2 h-5 w-px bg-line" />
            <ul className="flex items-center">
              {pro.map((c) => (
                <li key={c.slug}>
                  <Link href={`/categories/${c.slug}`} className={`${navLink} text-muted hover:text-ink`}>
                    {c.name}
                  </Link>
                </li>
              ))}
              {EDITORIAL.map((e) => (
                <li key={e.href} className="max-xl:hidden">
                  <Link href={e.href} className={`${navLink} text-muted hover:text-ink`}>{e.label}</Link>
                </li>
              ))}
            </ul>
          </Container>
        </nav>
      </header>
    </>
  );
}
