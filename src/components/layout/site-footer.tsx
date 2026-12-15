import Link from "next/link";
import type { CategoryData, StoreData } from "@/lib/catalog/types";
import { Container } from "@/components/ui/container";
import { Wordmark } from "@/components/ui/wordmark";

export function SiteFooter({ categories, store }: { categories: CategoryData[]; store: StoreData | null }) {
  return (
    <footer className="mt-24 bg-navy-deep text-white max-lg:pb-24 max-lg:[html[data-buybar]_&]:pb-44">
      <Container className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Wordmark inverted />
          <p className="max-w-sm text-[0.9375rem] text-white/80">
            Maquette de démonstration d&apos;une boutique en ligne et d&apos;un assistant en magasin pour Boncoin du Bricolage.
            Les produits, prix, stocks et marques affichés sont fictifs.
          </p>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">Rayons</h2>
          <ul className="space-y-2 text-[0.9375rem] text-white/80">
            {categories.map((c) => (
              <li key={c.slug}>
                <Link href={`/categories/${c.slug}`} className="hover:text-white hover:underline underline-offset-4">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-3 font-semibold">Découvrir</h2>
          <ul className="space-y-2 text-[0.9375rem] text-white/80">
            <li><Link href="/pieces" className="hover:text-white hover:underline underline-offset-4">Par pièce et par projet</Link></li>
            <li><Link href="/nouveautes" className="hover:text-white hover:underline underline-offset-4">Nouveautés</Link></li>
            <li><Link href="/promotions" className="hover:text-white hover:underline underline-offset-4">Promotions</Link></li>
            <li><Link href="/favorites" className="hover:text-white hover:underline underline-offset-4">Mes favoris</Link></li>
            <li><Link href="/credits" className="hover:text-white hover:underline underline-offset-4">Crédits photos</Link></li>
          </ul>
        </div>
        {store && (
          <div>
            <h2 className="mb-3 font-semibold">Le magasin</h2>
            <address className="space-y-2 text-[0.9375rem] not-italic text-white/80">
              <p>
                {store.address}
                <br />
                {store.city}
              </p>
              {store.phones.map((p) => (
                <p key={p}>
                  <a href={`tel:${p.replace(/\s/g, "")}`} className="hover:text-white hover:underline underline-offset-4">{p}</a>
                </p>
              ))}
              <p>
                <Link href="/store" className="font-semibold text-white underline underline-offset-4">Infos pratiques</Link>
              </p>
            </address>
          </div>
        )}
      </Container>
    </footer>
  );
}
