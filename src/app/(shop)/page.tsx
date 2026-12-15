import Link from "next/link";
import { ProductCard } from "@/components/product/product-card";
import { buttonClass } from "@/components/ui/button";
import { CategoryTiles } from "@/components/home/category-tiles";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { FridgeGuide } from "@/components/home/fridge-guide";
import { Hero, type Hotspot } from "@/components/home/hero";
import { ProductRail } from "@/components/home/product-rail";
import { SectionHeader } from "@/components/home/section-header";
import { StoreVisit } from "@/components/home/store-visit";
import { Container } from "@/components/ui/container";
import { Frame } from "@/components/ui/frame";
import { getCategories, getCollection, getCollections, getProduct, getProducts, getStore } from "@/lib/catalog/queries";
import { heroImage } from "@/lib/editorial";

/** Hotspots on the hero photo, mapped to catalogue products that resemble what is pictured. */
const HERO_SPOTS = [
  { slug: "miroir-soleil-rotin-60", x: 93, y: 32 },
  { slug: "voilage-140x260", x: 59, y: 22 },
  { slug: "olivier-artificiel-150", x: 28, y: 42 },
  { slug: "table-basse-ronde-chene", x: 48, y: 80 },
  { slug: "coussins-lin-lot-2", x: 78, y: 63 },
];

export default async function HomePage() {
  const [categories, newArrivals, rooms, projects, decor, decorStory, fridgeCards, store, spots] = await Promise.all([
    getCategories(),
    getProducts({ onlyNew: true, limit: 8 }),
    getCollections("ROOM"),
    getCollections("PROJECT"),
    getProducts({ categorySlug: "decoration", limit: 4 }),
    getCollection("decorer-mon-salon"),
    getProducts({ categorySlug: "refrigerateurs", sort: "prix-croissant" }),
    getStore(),
    Promise.all(HERO_SPOTS.map((s) => getProduct(s.slug))),
  ]);
  const fridges = (await Promise.all(fridgeCards.slice(0, 4).map((f) => getProduct(f.slug)))).filter((p) => p !== null);
  const hotspots: Hotspot[] = HERO_SPOTS.flatMap((s, i) => (spots[i] ? [{ product: spots[i], x: s.x, y: s.y }] : []));

  return (
    <>
      <Hero image={heroImage} hotspots={hotspots} />

      <Container as="section" className="mt-16 lg:mt-24">
        <SectionHeader id="rayons" title="Nos rayons" description="De la décoration au bricolage, tout ce qu'on trouve au magasin." />
        <CategoryTiles categories={categories} />
      </Container>

      <Container as="section" className="mt-16 lg:mt-24">
        <SectionHeader id="nouveautes" title="Nouveautés" href="/nouveautes" linkLabel="Toutes les nouveautés" />
        <ProductRail products={newArrivals} />
      </Container>

      <Container as="section" className="mt-16 lg:mt-24">
        <SectionHeader id="pieces" title="Par pièce" description="Partez de la pièce à aménager, on s'occupe de rassembler les produits." href="/pieces" linkLabel="Pièces et projets" />
        <CollectionTiles collections={rooms} rail />
      </Container>

      {decorStory && (
        <Container as="section" className="mt-16 lg:mt-24">
          <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-5">
              {/* Phones: a shorter photo, so the products come into view sooner. */}
              <Frame image={decorStory.image} label={decorStory.title} ratio="4/5" className="max-lg:aspect-[4/3]" sizes="(min-width: 1024px) 40vw, 100vw" />
            </div>
            <div className="flex min-w-0 flex-col lg:col-span-7">
              <h2 id="deco" className="type-h2">Un salon qui change, sans tout changer</h2>
              <p className="mt-3 max-w-xl text-muted">
                Un miroir, une lampe, un tapis : quelques pièces bien choisies suffisent à transformer une pièce.
              </p>
              {/* Phones: one swipeable row, like the other rails; a 2 × 2 grid from lg. */}
              <ul className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-x-5 lg:gap-y-8 lg:overflow-visible lg:px-0">
                {decor.map((p) => (
                  <li key={p.id} className="flex w-[46%] shrink-0 snap-start xs:w-[44%] sm:w-[31%] lg:w-auto">
                    <ProductCard product={p} sizes="(min-width: 1024px) 28vw, (min-width: 640px) calc((100vw - 48px) * 0.31), (min-width: 400px) calc((100vw - 32px) * 0.44), calc((100vw - 32px) * 0.46)" />
                  </li>
                ))}
              </ul>
              <Link href="/collections/decorer-mon-salon" className={buttonClass("secondary", "md", "mt-8 self-start")}>
                Voir le projet « {decorStory.title} »
              </Link>
            </div>
          </div>
        </Container>
      )}

      {fridges.length >= 2 && (
        <Container as="section" className="mt-16 lg:mt-24">
          <SectionHeader
            id="frigo"
            title="Bien choisir son réfrigérateur"
            description="Capacité, No Frost, consommation et largeur : les critères qui comptent, côte à côte."
            href="/categories/refrigerateurs"
            linkLabel="Tous les réfrigérateurs"
          />
          <FridgeGuide fridges={fridges} />
        </Container>
      )}

      <Container as="section" className="mt-16 lg:mt-24">
        <SectionHeader id="projets" title="Vos projets" description="Des sélections prêtes à comparer pour les travaux les plus courants." />
        <CollectionTiles collections={projects} variant="project" rail />
      </Container>

      {store && (
        // -mb-24 cancels the footer's top margin: the two navy blocks follow each other without a light band.
        <div className="mt-16 -mb-24 lg:mt-24">
          <StoreVisit store={store} />
        </div>
      )}
    </>
  );
}
