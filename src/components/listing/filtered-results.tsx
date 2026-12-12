import Link from "next/link";
import { X } from "lucide-react";
import {
  activeFilters,
  applyFilters,
  buildFacets,
  hasFilters,
  parseSelection,
  queryWithout,
  queryWithoutFilters,
} from "@/lib/catalog/facets";
import { sortCards } from "@/lib/catalog/sort";
import type { SortKey } from "@/lib/catalog/types";
import type { SearchDocument } from "@/lib/search/types";
import { ProductGrid } from "@/components/product/product-grid";
import { buttonClass } from "@/components/ui/button";
import { FilterDrawer } from "./filter-drawer";
import { FilterPanel } from "./filter-panel";
import { SortSelect } from "./sort-select";

interface Props {
  /** Products before filters, in their base order (search relevance or listing order). */
  pool: SearchDocument[];
  params: Record<string, string | string[] | undefined>;
  sort: SortKey;
  /** Path the filter links point to (e.g. /categories/refrigerateurs). */
  basePath: string;
  /** Search: keep the engine order for "Pertinence" and offer a Rayon filter. */
  search?: boolean;
  gridLabel?: string;
}

/** Filters sidebar (desktop) or drawer (mobile), active filter chips, sort and the product grid. */
export function FilteredResults({ pool, params, sort, basePath, search = false, gridLabel }: Props) {
  const selection = parseSelection(params);
  const groups = buildFacets(pool, selection, { categories: search });
  const products = sortCards(applyFilters(pool, selection).map((d) => d.card), sort, search);
  const active = activeFilters(selection, groups);
  const clearHref = `${basePath}${queryWithoutFilters(params)}`;
  const panel = {
    groups,
    priceMin: selection.priceMin === null ? null : selection.priceMin / 100,
    priceMax: selection.priceMax === null ? null : selection.priceMax / 100,
    inStock: selection.inStock,
  };

  return (
    <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10">
      <aside aria-label="Filtres" className="hidden lg:block">
        <h2 className="type-h3 mb-4">Filtres</h2>
        <FilterPanel idPrefix="sidebar" {...panel} />
      </aside>
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-y border-line py-2">
          <p className="text-[0.9375rem] font-medium" aria-live="polite">
            {products.length} produit{products.length > 1 ? "s" : ""}
          </p>
          {/* Phones: filter and sort share a full-width row under the count. */}
          <div className="flex w-full items-center gap-2 sm:w-auto sm:gap-3">
            <div className="shrink-0 lg:contents">
              <FilterDrawer {...panel} count={products.length} activeCount={active.length} clearHref={clearHref} />
            </div>
            {products.length > 1 && <SortSelect value={sort} className="min-w-0 flex-1 sm:flex-none" />}
          </div>
        </div>
        {active.length > 0 && (
          <div className="mb-6 flex flex-wrap items-center gap-2">
            <ul className="flex flex-wrap gap-2" aria-label="Filtres actifs">
              {active.map((f) => (
                <li key={`${f.param}=${f.value ?? ""}`}>
                  <Link
                    href={`${basePath}${queryWithout(params, f.param, f.value)}`}
                    scroll={false}
                    replace
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-(--radius-control) border border-ink bg-white pr-2.5 pl-3 text-[0.9375rem] font-medium hover:bg-sand"
                  >
                    {f.label}
                    <X aria-hidden size={16} />
                    <span className="sr-only">(retirer ce filtre)</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={clearHref} scroll={false} replace className="inline-flex min-h-11 items-center px-1 text-[0.9375rem] font-medium text-navy underline underline-offset-4 hover:text-ink">
              Tout effacer
            </Link>
          </div>
        )}
        {products.length > 0 ? (
          <ProductGrid products={products} priorityCount={4} label={gridLabel} />
        ) : (
          <div className="rounded-(--radius-frame) bg-sand px-6 py-12 text-center">
            <p className="type-h3">{hasFilters(selection) ? "Aucun produit ne correspond à ces filtres" : "Aucun produit pour le moment."}</p>
            <p className="mt-2 text-muted">{hasFilters(selection) ? "Retirez un filtre ou élargissez le prix." : "Parcourez les autres rayons ou lancez une recherche."}</p>
            {hasFilters(selection) ? (
              <Link href={clearHref} scroll={false} replace className={buttonClass("primary", "md", "mt-5")}>
                Tout effacer
              </Link>
            ) : (
              <Link href="/" className="mt-5 inline-flex min-h-11 items-center font-semibold text-navy underline underline-offset-4">
                Retour à l&apos;accueil
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
