import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SearchField } from "@/components/layout/search-field";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { FilteredResults } from "@/components/listing/filtered-results";
import { GridSkeleton, parseSort } from "@/components/listing/listing";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getCategories } from "@/lib/catalog/queries";
import { priceLabel } from "@/lib/search/parse";
import { searchCatalog } from "@/lib/search/server";
import { AssistantSection } from "@/components/assistant/assistant-section";
import { SEARCH_PROMPTS } from "@/lib/assistant/understand";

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
  const params = await searchParams;
  const raw = params.q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").slice(0, 100).trim();
  const [outcome, categories] = await Promise.all([q ? searchCatalog(q) : null, getCategories()]);
  const hits = outcome?.hits ?? [];
  const parsed = outcome?.parsed;
  const criteria = parsed ? [priceLabel(parsed), ...parsed.attributes.map((a) => a.label)].filter((c): c is string => !!c) : [];
  const plainQuery = parsed?.tokens.join(" ") ?? "";
  const filteredOut = outcome && plainQuery !== "" && criteria.length > 0 && hits.length === 0 && outcome.countWithoutFilters > 0;
  return (
    <>
      <h1 className="type-h1 mt-4">{q ? <>Résultats pour « {q} »</> : "Rechercher"}</h1>
      <SearchField key={q} className="mt-5 max-w-2xl" defaultValue={q} id="search-page-field" />
      {criteria.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[0.9375rem] text-muted">Critères compris :</span>
          <ul className="flex flex-wrap gap-2" aria-label="Critères compris dans votre recherche">
            {criteria.map((c) => (
              <li key={c} className="inline-flex min-h-8 items-center rounded-(--radius-control) bg-sand px-3 text-[0.9375rem] font-medium">
                {c}
              </li>
            ))}
          </ul>
          {plainQuery && (
            <Link href={`/search?q=${encodeURIComponent(plainQuery)}`} className="inline-flex min-h-11 items-center px-1 text-[0.9375rem] font-medium text-navy underline underline-offset-4 hover:text-ink">
              Rechercher sans ces critères
            </Link>
          )}
        </div>
      )}
      {parsed && parsed.ignored.length > 0 && (
        <p className="mt-3 text-[0.9375rem] text-muted">
          « {parsed.ignored.join(", ")} » n&apos;a pas servi de filtre : comparez les capacités indiquées sur chaque fiche.
        </p>
      )}
      {outcome?.approximate && hits.length > 0 && (
        <p className="mt-4 text-[0.9375rem] text-muted">Aucun produit ne contient tous vos mots : voici les plus proches.</p>
      )}
      {hits.length > 0 ? (
        <>
          <FilteredResults pool={hits.map((h) => h.doc)} params={params} sort={parseSort(params.tri)} basePath="/search" search />
          <div className="mt-14">
            <AssistantSection
              key={q}
              title="Besoin d'aide pour choisir ?"
              intro={`Posez une question sur les résultats pour «\u00a0${q}\u00a0»\u00a0: les réponses viennent du catalogue.`}
              prompts={SEARCH_PROMPTS}
              query={q}
              filtered={Object.keys(params).some((k) => k !== "q" && k !== "tri")}
            />
          </div>
        </>
      ) : filteredOut ? (
        <div className="mt-6 rounded-(--radius-frame) bg-sand p-6">
          <p className="type-h3">Aucun produit ne correspond à ces critères</p>
          <p className="mt-2 text-muted">
            {outcome.countWithoutFilters} produit{outcome.countWithoutFilters > 1 ? "s correspondent" : " correspond"} à « {plainQuery} » sans ces critères.
          </p>
          <Link href={`/search?q=${encodeURIComponent(plainQuery)}`} className={buttonClass("primary", "md", "mt-4")}>
            Voir {outcome.countWithoutFilters > 1 ? `les ${outcome.countWithoutFilters} produits` : "le produit"}
          </Link>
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
