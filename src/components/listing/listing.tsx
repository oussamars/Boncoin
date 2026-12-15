import Link from "next/link";
import { Suspense } from "react";
import type { ProductQuery, SortKey } from "@/lib/catalog/types";
import { SORT_OPTIONS } from "@/lib/catalog/types";
import { getProducts, getSearchDocuments } from "@/lib/catalog/queries";
import { FilteredResults } from "./filtered-results";
import { Container } from "@/components/ui/container";
import { ProductGrid } from "@/components/product/product-grid";
import { Breadcrumbs, type Crumb } from "./breadcrumbs";
import { SortSelect } from "./sort-select";

interface ListingProps {
  title: string;
  description?: string | null;
  crumbs: Crumb[];
  chips?: { href: string; label: string; count?: number; active?: boolean }[];
  query: Omit<ProductQuery, "sort">;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  note?: React.ReactNode;
  emptyMessage?: string;
  /** Category pages: show filters (facets) for the category's products. */
  filterable?: { categorySlug: string; basePath: string };
}

/** Shared listing layout: static header (prerendered) + product grid streamed under Suspense (reads ?tri=). */
export function Listing({ title, description, crumbs, chips, query, searchParams, note, emptyMessage, filterable }: ListingProps) {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={crumbs} />
      <header className="mt-4 max-w-3xl">
        <h1 className="type-h1">{title}</h1>
        {description && <p className="mt-3 text-[1.0625rem] text-muted">{description}</p>}
        {note}
      </header>
      {chips && chips.length > 0 && (
        <nav aria-label="Sous-catégories" className="-mx-4 mt-6 overflow-x-auto px-4 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
          <ul className="flex gap-2 lg:flex-wrap">
            {chips.map((c) => (
              <li key={c.href} className="shrink-0">
                <Link
                  href={c.href}
                  aria-current={c.active ? "page" : undefined}
                  className={
                    c.active
                      ? "inline-flex min-h-11 items-center rounded-(--radius-control) bg-ink px-4 text-[0.9375rem] font-medium text-paper"
                      : "inline-flex min-h-11 items-center rounded-(--radius-control) border border-line bg-white px-4 text-[0.9375rem] font-medium hover:border-ink"
                  }
                >
                  {c.label}
                  {c.count !== undefined && <span className={c.active ? "ms-1.5 text-paper/70" : "ms-1.5 text-muted"}>{c.count}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <Suspense fallback={<GridSkeleton />}>
        {filterable ? (
          <FilterableResults filterable={filterable} searchParams={searchParams} />
        ) : (
          <ListingResults query={query} searchParams={searchParams} emptyMessage={emptyMessage} />
        )}
      </Suspense>
    </Container>
  );
}

export function parseSort(raw: string | string[] | undefined): SortKey {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return SORT_OPTIONS.some((o) => o.value === value) ? (value as SortKey) : "pertinence";
}

async function FilterableResults({ filterable, searchParams }: Required<Pick<ListingProps, "filterable" | "searchParams">>) {
  const [params, { docs }] = await Promise.all([searchParams, getSearchDocuments()]);
  const pool = docs.filter((d) => d.categories.some((c) => c.slug === filterable.categorySlug));
  return <FilteredResults pool={pool} params={params} sort={parseSort(params.tri)} basePath={filterable.basePath} />;
}

async function ListingResults({ query, searchParams, emptyMessage }: Pick<ListingProps, "query" | "searchParams" | "emptyMessage">) {
  const sort = parseSort((await searchParams).tri);
  const products = await getProducts({ ...query, sort });
  return (
    <section aria-label="Produits" className="mt-6 lg:mt-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-line py-2">
        <p className="text-[0.9375rem] font-medium" aria-live="polite">
          {products.length} produit{products.length > 1 ? "s" : ""}
        </p>
        {products.length > 1 && <SortSelect value={sort} />}
      </div>
      {products.length ? (
        <ProductGrid products={products} priorityCount={4} />
      ) : (
        <div className="rounded-(--radius-frame) bg-sand px-6 py-12 text-center">
          <p className="type-h3">{emptyMessage ?? "Aucun produit pour le moment."}</p>
          <p className="mt-2 text-muted">Parcourez les autres rayons ou lancez une recherche.</p>
          <Link href="/" className="mt-5 inline-flex min-h-11 items-center font-semibold text-navy underline underline-offset-4">Retour à l&apos;accueil</Link>
        </div>
      )}
    </section>
  );
}

export function GridSkeleton() {
  return (
    <div aria-hidden className="mt-6 lg:mt-8">
      <div className="mb-6 h-[60px] border-y border-line" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i}>
            <div className="aspect-[4/5] animate-pulse rounded-(--radius-frame) bg-sand motion-reduce:animate-none" />
            <div className="mt-3 h-4 w-3/4 rounded-(--radius-control) bg-sand" />
            <div className="mt-2 h-4 w-1/2 rounded-(--radius-control) bg-sand" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Placeholder for a whole listing page while URL-specific data resolves (instant navigations). */
export function ListingSkeleton() {
  return (
    <Container className="pt-5 lg:pt-8" aria-busy>
      <div aria-hidden className="h-8 w-48 rounded-(--radius-control) bg-sand" />
      <div aria-hidden className="mt-4 h-11 w-72 max-w-full rounded-(--radius-control) bg-sand" />
      <div aria-hidden className="mt-3 h-5 w-[32rem] max-w-full rounded-(--radius-control) bg-sand" />
      <GridSkeleton />
      <span className="sr-only">Chargement des produits…</span>
    </Container>
  );
}
