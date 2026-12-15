import Link from "next/link";
import { ChevronDown } from "lucide-react";
import type { CategoryData, StoreData } from "@/lib/catalog/types";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/ui/wordmark";

type FooterLink = { href: string; label: string };

const DISCOVER: FooterLink[] = [
  { href: "/pieces", label: "Par pièce et par projet" },
  { href: "/nouveautes", label: "Nouveautés" },
  { href: "/promotions", label: "Promotions" },
  { href: "/favorites", label: "Mes favoris" },
  { href: "/credits", label: "Crédits photos" },
];

/**
 * A link group. Phones: a native fold with 44 px rows (the bottom bar and the category sheet already give these
 * links). From md: an open column. The hidden twin is display:none, so it is never read twice.
 */
function LinkGroup({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <>
      <details className="group border-b border-white/15 md:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between font-semibold [&::-webkit-details-marker]:hidden">
          {title}
          <ChevronDown aria-hidden size={20} className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
        </summary>
        <ul className="pb-3 text-[0.9375rem] text-white/80">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="flex min-h-11 items-center hover:text-white hover:underline underline-offset-4">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </details>
      <div className="max-md:hidden">
        <h2 className="mb-3 font-semibold">{title}</h2>
        <ul className="space-y-2 text-[0.9375rem] text-white/80">
          {links.map((l) => (
            <li key={l.href}>
              <Link href={l.href} className="hover:text-white hover:underline underline-offset-4">
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function SiteFooter({ categories, store }: { categories: CategoryData[]; store: StoreData | null }) {
  return (
    <footer className="mt-24 bg-navy-deep text-white max-lg:pb-24 max-lg:[html[data-buybar]_&]:pb-44">
      <Container className="grid gap-x-10 py-14 max-md:gap-y-0 md:grid-cols-2 md:gap-y-10 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div className="space-y-4 max-md:mb-8">
          <Wordmark inverted />
          <p className="max-w-sm text-[0.9375rem] text-white/80">
            Maquette de démonstration d&apos;une boutique en ligne et d&apos;un assistant en magasin pour Boncoin du Bricolage.
            Les produits, prix, stocks et marques affichés sont fictifs.
          </p>
        </div>
        <div className="max-md:border-t max-md:border-white/15">
          <LinkGroup title="Rayons" links={categories.map((c) => ({ href: `/categories/${c.slug}`, label: c.name }))} />
        </div>
        <LinkGroup title="Découvrir" links={DISCOVER} />
        {store && (
          <div className="max-md:mt-8">
            <h2 className="mb-3 font-semibold">Le magasin</h2>
            <address className="space-y-2 text-[0.9375rem] not-italic text-white/80">
              <p>
                {store.address}
                <br />
                {store.city}
              </p>
              {store.phones.map((p) => (
                <p key={p}>
                  <a href={`tel:${p.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center hover:text-white hover:underline underline-offset-4 md:min-h-0">
                    {p}
                  </a>
                </p>
              ))}
              <p>
                <Link href="/store" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4 md:min-h-0">
                  Infos pratiques
                </Link>
              </p>
            </address>
          </div>
        )}
      </Container>
    </footer>
  );
}
