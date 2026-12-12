import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchField } from "@/components/layout/search-field";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { GridSkeleton } from "@/components/listing/listing";
import { ProductGrid } from "@/components/product/product-grid";
import { Container } from "@/components/ui/container";
import { getCategories, getProducts } from "@/lib/catalog/queries";
import { basicSearch } from "@/lib/search/basic";

export const metadata: Metadata = { title: "Recherche", robots: { index: false } };

export default function SearchPage({ searchParams }: PageProps<"/search">) {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/search", label: "Recherche" }]} />
      <Suspense fallback={<GridSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

async function Results({ searchParams }: { searchParams: PageProps<"/search">["searchParams"] }) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 100).trim();
  const [all, categories] = await Promise.all([getProducts({}), getCategories()]);
  const results = q ? basicSearch(all, q) : [];
  return (
    <>
      <h1 className="type-h1 mt-4">{q ? <>Résultats pour « {q} »</> : "Rechercher"}</h1>
      <SearchField className="mt-5 max-w-2xl" defaultValue={q} id="search-page-field" />
      {q && (
        <p className="mt-4 text-[0.9375rem] font-medium" aria-live="polite">
          {results.length} produit{results.length > 1 ? "s" : ""}
        </p>
      )}
      {results.length > 0 ? (
        <div className="mt-6">
          <ProductGrid products={results} priorityCount={4} />
        </div>
      ) : (
        q && (
          <div className="mt-6 rounded-(--radius-frame) bg-sand p-6">
            <p className="type-h3">Aucun produit ne correspond à « {q} »</p>
            <p className="mt-2 text-muted">Vérifiez l&apos;orthographe, essayez un mot plus général, ou parcourez un rayon :</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link href={`/categories/${c.slug}`} className="inline-flex min-h-11 items-center rounded-(--radius-control) border border-line bg-white px-4 font-medium hover:border-ink">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </>
  );
}
