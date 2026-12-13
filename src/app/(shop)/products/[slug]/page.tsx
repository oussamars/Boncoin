import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Store, Truck } from "lucide-react";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Gallery } from "@/components/product/gallery";
import { ProductCard } from "@/components/product/product-card";
import { CompareButton } from "@/components/product/compare-button";
import { PurchasePanel } from "@/components/product/purchase-panel";
import { AssistantSection } from "@/components/assistant/assistant-section";
import { PRODUCT_PROMPTS } from "@/lib/assistant/understand";
import { TrackOnView } from "@/components/product/track-on-view";
import { ShareButton } from "@/components/product/share-button";
import { SpecTable } from "@/components/product/spec-table";
import { StorePanel } from "@/components/store/store-panel";
import { Container } from "@/components/ui/container";
import { Tag } from "@/components/ui/tag";
import { getProduct, getProductSlugs } from "@/lib/catalog/queries";
import type { ProductCardData, ProductDetailData } from "@/lib/catalog/types";

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/products/[slug]">): Promise<Metadata> {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  return {
    title: p.title,
    description: p.subtitle ? `${p.title} : ${p.subtitle}.` : p.title,
    // One canonical URL per product: ?mode=store is presentation only and never indexed separately.
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.title, images: p.image ? [{ url: `${p.image.url}&w=1200&q=70&auto=format` }] : undefined },
  };
}

export default function ProductPage({ params }: PageProps<"/products/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: PageProps<"/products/[slug]">["params"] }) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();
  const keySpecs = product.specs.filter((s) => s.value).slice(0, 4);

  return (
    <>
      <Container className="pt-5 lg:pt-8">
        <Breadcrumbs items={[...product.categoryPath.map((c) => ({ href: `/categories/${c.slug}`, label: c.name })), { href: `/products/${product.slug}`, label: product.title }]} />

        <div className="mt-5 grid gap-8 md:grid-cols-12 md:gap-8 lg:gap-12">
          <div className="md:col-span-6 lg:col-span-7">
            <Gallery images={product.images} title={product.title} />
          </div>

          <div className="md:col-span-6 lg:col-span-5">
            <div className="md:sticky md:top-36">
              <div className="flex flex-wrap items-center gap-2">
                {product.isNew && <Tag tone="new">Nouveau</Tag>}
                {product.isDemo && <Tag tone="demo">Produit de démonstration</Tag>}
              </div>
              <p className="mt-3 text-[0.9375rem] text-muted">
                {product.brand ? (
                  <>
                    {product.brand} <span className="text-[0.8125rem]">(marque fictive)</span>
                  </>
                ) : (
                  product.category.name
                )}
              </p>
              <h1 className="type-h1 mt-1">{product.title}</h1>
              {product.subtitle && <p className="mt-2 text-[1.0625rem] text-muted">{product.subtitle}</p>}

              {keySpecs.length > 0 && (
                <ul className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-(--radius-frame) border border-line bg-line">
                  {keySpecs.map((s) => (
                    <li key={s.key} className="bg-paper px-3 py-2.5">
                      <span className="block text-[0.8125rem] text-muted">{s.label}</span>
                      <span className="block font-semibold">
                        <bdi>{s.value}</bdi>
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-6">
                <PurchasePanel
                  productId={product.id}
                  title={product.title}
                  variants={product.variants}
                  compareAtMinor={product.compareAtMinor}
                  basePriceMinor={product.basePriceMinor}
                />
              </div>
              <CompareButton productId={product.id} title={product.title} variant="panel" className="mt-3" />
              <TrackOnView type="PRODUCT_VIEW" productIds={[product.id]} />
              <Suspense fallback={null}>
                <StorePanel product={product} />
              </Suspense>

              <ul className="mt-6 space-y-3 border-t border-line pt-5 text-[0.9375rem]">
                <li className="flex gap-3">
                  <Store aria-hidden size={20} className="mt-0.5 shrink-0 text-navy" />
                  <span>
                    <span className="font-semibold">Retrait au magasin de Tassila</span>
                    <span className="block text-muted">Option de démonstration : aucune commande réelle n&apos;est préparée.</span>
                  </span>
                </li>
                <li className="flex gap-3">
                  <Truck aria-hidden size={20} className="mt-0.5 shrink-0 text-navy" />
                  <span>
                    <span className="font-semibold">Livraison</span>
                    <span className="block text-muted">Zones, délais et tarifs à confirmer avec le magasin.</span>
                  </span>
                </li>
              </ul>

              <div className="mt-4 flex flex-wrap items-center gap-x-6">
                <ShareButton path={`/products/${product.slug}`} title={product.title} />
                <p className="text-sm text-muted tabular-nums">Réf. {product.sku}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-12 lg:mt-20 lg:grid-cols-12 lg:gap-12">
          <section aria-labelledby="description" className="lg:col-span-5">
            <h2 id="description" className="type-h2">Description</h2>
            <p className="mt-4 max-w-prose text-[1.0625rem] leading-relaxed">{product.description}</p>
            <p className="mt-6 rounded-(--radius-control) border border-line px-4 py-3 text-sm text-muted">
              Produit de démonstration : prix, stock, marque et caractéristiques sont fictifs et servent à illustrer la plateforme.
            </p>
          </section>
          <section aria-labelledby="caracteristiques" className="lg:col-span-7">
            <h2 id="caracteristiques" className="type-h2">Caractéristiques</h2>
            <div className="mt-4">
              <SpecTable specs={product.specs} sku={product.sku} />
            </div>
          </section>
        </div>

        <div className="mt-14 lg:mt-20">
          <AssistantSection
            title="Une question sur ce produit ?"
            intro={"Taille adaptée à votre foyer, modèle moins cher, accessoires, termes techniques\u00a0: les réponses viennent de la fiche et du catalogue."}
            prompts={PRODUCT_PROMPTS}
            productId={product.id}
          />
        </div>
      </Container>

      <RelatedSections product={product} />
    </>
  );
}

function RelatedSections({ product }: { product: ProductDetailData }) {
  const sections: { id: string; title: string; description?: string; items: ProductCardData[] }[] = [];
  if (product.complementary.length) sections.push({ id: "complements", title: "Pour compléter", description: "Des produits qui vont avec, choisis pour leur usage.", items: product.complementary });
  if (product.upgrade) sections.push({ id: "superieur", title: "Un cran au-dessus", description: "Le modèle suivant dans la même catégorie, si vous hésitez.", items: [product.upgrade] });
  if (product.similar.length) sections.push({ id: "similaires", title: "Produits similaires", description: `D'autres ${product.category.name.toLowerCase()} à des prix proches.`, items: product.similar });
  if (!sections.length) return null;
  return (
    <Container className="mt-16 space-y-16 lg:mt-24">
      {sections.map((s) => (
        <section key={s.id} aria-labelledby={s.id}>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id={s.id} className="type-h2">{s.title}</h2>
              {s.description && <p className="mt-2 text-muted">{s.description}</p>}
            </div>
            {s.id === "similaires" && (
              <Link href={`/categories/${product.category.slug}`} className="inline-flex min-h-11 items-center font-semibold text-navy underline underline-offset-4">
                Voir tout le rayon
              </Link>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-4 xl:gap-x-6">
            {s.items.map((p) => (
              <li key={p.id} className="flex">
                <ProductCard product={p} sizes="(min-width: 768px) 24vw, 46vw" />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Container>
  );
}

function ProductSkeleton() {
  return (
    <Container className="pt-5 lg:pt-8" >
      <div aria-hidden className="h-8 w-64 rounded bg-sand" />
      <div aria-hidden className="mt-5 grid gap-8 md:grid-cols-12 md:gap-8 lg:gap-12">
        <div className="aspect-[4/5] rounded-(--radius-frame) bg-sand md:col-span-6 lg:col-span-7" />
        <div className="space-y-4 md:col-span-6 lg:col-span-5">
          <div className="h-10 w-3/4 rounded bg-sand" />
          <div className="h-6 w-1/2 rounded bg-sand" />
          <div className="h-24 rounded bg-sand" />
          <div className="h-12 rounded bg-sand" />
        </div>
      </div>
      <p className="sr-only">Chargement du produit…</p>
    </Container>
  );
}
