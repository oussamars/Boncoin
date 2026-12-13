import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { Frame } from "@/components/ui/frame";
import { Price } from "@/components/ui/price";
import { Tag } from "@/components/ui/tag";
import { cx } from "@/components/ui/cx";
import { TrackOnView } from "@/components/product/track-on-view";
import { buildComparison, compareAlternatives, hasPriceRange, type Comparison } from "@/lib/catalog/compare";
import { getSearchDocuments } from "@/lib/catalog/queries";
import type { ProductCardData } from "@/lib/catalog/types";
import { idSchema } from "@/lib/ids";
import { MAX_COMPARE } from "@/lib/limits";
import { formatPrice } from "@/lib/money";
import { AddToComparison, CompareFromDevice, RemoveFromComparison, SyncCompare } from "./compare-actions";

export const metadata: Metadata = {
  title: "Comparer",
  robots: { index: false },
};

type Params = Record<string, string | string[] | undefined>;

export default function ComparePage({ searchParams }: PageProps<"/compare">) {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/compare", label: "Comparer" }]} />
      <h1 className="type-h1 mt-4">Comparer</h1>
      <Suspense fallback={<p className="mt-6 text-muted">Chargement de la comparaison…</p>}>
        <CompareContent searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}

/** ids from the URL: valid, unique, at most MAX_COMPARE. */
function parseIds(raw: Params["ids"]): string[] {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value) return [];
  return [...new Set(value.split(","))].filter((id) => idSchema.safeParse(id).success).slice(0, MAX_COMPARE);
}

const compareHref = (ids: string[], diff = false) => `/compare?ids=${ids.join(",")}${diff ? "&diff=1" : ""}`;

async function CompareContent({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const ids = parseIds(params.ids);
  if (!ids.length) return <CompareFromDevice />;

  const { docs } = await getSearchDocuments();
  const byId = new Map(docs.map((d) => [d.card.id, d]));
  const compared = ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  const shownIds = compared.map((d) => d.card.id);
  const missing = ids.length - compared.length;
  const onlyDiff = params.diff === "1";
  const comparison = buildComparison(compared);
  const { cheaper, upgrade } = compareAlternatives(docs, compared);

  return (
    <>
      <SyncCompare ids={shownIds} />
      {shownIds.length >= 2 && <TrackOnView type="COMPARE" productIds={shownIds} />}
      {missing > 0 && (
        <p className="mt-4 rounded-(--radius-control) bg-sand px-4 py-3 text-[0.9375rem]">
          {missing > 1 ? `${missing} produits ne sont plus au catalogue et ont été retirés.` : "Un produit n'est plus au catalogue et a été retiré."}
        </p>
      )}
      {compared.length === 0 ? (
        <CompareFromDevice gone={ids} />
      ) : (
        <>
          {compared.length === 1 && <p className="mt-4 text-muted">Ajoutez au moins un autre produit pour les comparer côte à côte.</p>}
          {!comparison.sameKind && compared.length > 1 && <MixedKinds comparison={comparison} />}
          {comparison.sameKind && compared.length > 1 && (
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <p className="text-[0.9375rem] text-muted">
                {onlyDiff ? "Seules les lignes qui diffèrent sont affichées." : "Les lignes qui diffèrent sont signalées."}
              </p>
              <Link
                href={compareHref(shownIds, !onlyDiff)}
                replace
                scroll={false}
                className="inline-flex min-h-11 items-center rounded-(--radius-control) border border-line bg-white px-4 text-[0.9375rem] font-medium hover:border-ink"
              >
                {onlyDiff ? "Afficher toutes les caractéristiques" : "Afficher seulement les différences"}
              </Link>
            </div>
          )}
          {comparison.priceVaries && comparison.sameKind && compared.length > 1 && (
            <p className="mt-4 text-[0.9375rem] text-muted">Certains prix dépendent de la version choisie : l&apos;écart de prix n&apos;est pas calculé.</p>
          )}
          <CompareTable comparison={comparison} ids={shownIds} onlyDiff={onlyDiff && comparison.sameKind} />
          {(cheaper || upgrade) && (
            <section aria-labelledby="alternatives" className="mt-12">
              <h2 id="alternatives" className="type-h2">
                Autres choix du même rayon
              </h2>
              <ul className="mt-5 grid gap-4 md:grid-cols-2">
                {cheaper && (
                  <Alternative
                    label="Moins cher"
                    product={cheaper}
                    reference={comparison.priceVaries ? null : Math.min(...comparison.products.map((p) => p.priceMinor))}
                    ids={shownIds}
                  />
                )}
                {upgrade && (
                  <Alternative
                    label="Un cran au-dessus"
                    product={upgrade}
                    reference={comparison.priceVaries ? null : Math.max(...comparison.products.map((p) => p.priceMinor))}
                    ids={shownIds}
                  />
                )}
              </ul>
            </section>
          )}
        </>
      )}
    </>
  );
}

function MixedKinds({ comparison }: { comparison: Comparison }) {
  // Only groups that still make a comparison (2 products or more).
  const groups = comparison.kinds.filter((k) => k.ids.length >= 2);
  return (
    <div className="mt-6 rounded-(--radius-frame) bg-sand p-5">
      <p className="font-semibold">Ces produits ne sont pas du même type</p>
      <p className="mt-1 text-[0.9375rem] text-muted">
        Leurs caractéristiques ne se comparent pas ligne à ligne : seuls le prix et la disponibilité sont mis côte à côte.
      </p>
      {groups.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {groups.map((k) => (
            <li key={k.label}>
              <Link
                href={compareHref(k.ids)}
                className="inline-flex min-h-11 items-center rounded-(--radius-control) border border-line bg-white px-4 text-[0.9375rem] font-medium hover:border-ink"
              >
                Garder seulement : {k.label} ({k.ids.length})
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CompareTable({ comparison, ids, onlyDiff }: { comparison: Comparison; ids: string[]; onlyDiff: boolean }) {
  const { products, priceGaps } = comparison;
  const rows = onlyDiff ? comparison.rows.filter((r) => r.differs) : comparison.rows;
  const n = products.length;
  // Price gaps only mean something between products of the same kind.
  const gaps = n > 1 ? priceGaps : null;
  return (
    // Phones: each value column keeps a readable width and the table scrolls sideways past 2 products.
    <div className="relative -mx-4 mt-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <table className="w-full table-fixed border-collapse" style={{ minWidth: `${n * 9.5}rem`, maxWidth: `${14 + n * 18}rem` }}>
        <caption className="sr-only">
          Comparaison de {n} produit{n > 1 ? "s" : ""}
        </caption>
        <colgroup>
          <col className="max-md:hidden md:w-48 lg:w-56" />
          {products.map((p) => (
            <col key={p.id} />
          ))}
        </colgroup>
        <thead>
          <tr>
            <td className="max-md:hidden" />
            {products.map((p, i) => (
              <th key={p.id} scope="col" className="px-2 pb-4 text-start align-top font-normal first-of-type:ps-0 md:first-of-type:ps-2">
                <div className="relative max-w-52">
                  <Link href={`/products/${p.slug}`} tabIndex={-1} aria-hidden>
                    <Frame image={p.image} label={p.title} sizes="(min-width: 768px) 208px, 45vw" ratio="1/1" priority />
                  </Link>
                  <div className="absolute top-1.5 end-1.5">
                    <RemoveFromComparison id={p.id} ids={ids} title={p.title} />
                  </div>
                </div>
                <Link href={`/products/${p.slug}`} className="mt-3 line-clamp-3 leading-snug font-semibold underline-offset-4 hover:underline">
                  {p.title}
                </Link>
                <Price className="mt-2" priceMinor={p.priceMinor} maxPriceMinor={p.maxPriceMinor} compareAtMinor={p.compareAtMinor} />
                {gaps &&
                  (gaps[i] === 0 ? (
                    <Tag tone="new" className="mt-2">
                      Le moins cher
                    </Tag>
                  ) : (
                    <p className="mt-1 text-sm text-muted tabular-nums">+{formatPrice(gaps[i])} par rapport au moins cher</p>
                  ))}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={n + 1} className="py-4 text-muted">
                Aucune différence entre ces produits sur les caractéristiques communiquées.
              </td>
            </tr>
          )}
          {rows.map((r) => (
            <RowPair key={r.key} label={r.label} help={r.help} values={r.values} differs={r.differs && n > 1} n={n} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RowPair({ label, help, values, differs, n }: { label: string; help?: string; values: (string | null)[]; differs: boolean; n: number }) {
  const badge = differs && (
    <span className="ms-2 inline-flex rounded-(--radius-tag) bg-yellow px-1.5 text-[0.75rem] font-semibold text-ink">Diffère</span>
  );
  return (
    <>
      {/* Phones: the label is a header row above the values; from md it becomes the first column. */}
      <tr className="md:hidden">
        <th scope="colgroup" colSpan={n} className="border-t border-line pt-3 text-start text-sm font-semibold text-muted">
          {label}
          {badge}
        </th>
      </tr>
      <tr className={cx("md:border-t md:border-line", differs && "md:bg-sand/50")}>
        <th scope="row" className="py-3 pe-4 text-start align-top text-[0.9375rem] font-medium max-md:hidden md:ps-3">
          {label}
          {differs ? badge : null}
          {help && <span className="mt-1 block text-sm font-normal text-muted">{help}</span>}
        </th>
        {values.map((v, i) => (
          <td key={i} className="px-2 py-3 align-top text-[0.9375rem] first-of-type:ps-0 max-md:pt-1 md:first-of-type:ps-2">
            {v === null ? <span className="text-muted italic">Non communiqué</span> : <bdi>{v}</bdi>}
          </td>
        ))}
      </tr>
    </>
  );
}

function Alternative({ label, product: p, reference, ids }: { label: string; product: ProductCardData; reference: number | null; ids: string[] }) {
  // No gap when either price depends on the chosen version (it would not be exact).
  const gap = reference === null || hasPriceRange(p) ? null : p.priceMinor - reference;
  return (
    <li className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-(--radius-frame) border border-line bg-white p-3 sm:grid-cols-[6rem_minmax(0,1fr)]">
      <Link href={`/products/${p.slug}`} tabIndex={-1} aria-hidden>
        <Frame image={p.image} label={p.title} sizes="96px" ratio="1/1" />
      </Link>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-navy">{label}</p>
        <Link href={`/products/${p.slug}`} className="mt-0.5 line-clamp-2 leading-snug font-semibold underline-offset-4 hover:underline">
          {p.title}
        </Link>
        <p className="mt-1 text-[0.9375rem] tabular-nums">
          {hasPriceRange(p) && "À partir de "}
          {formatPrice(p.priceMinor)}
          {gap !== null && (
            <span className="text-muted">
              {" "}
              ({gap < 0 ? "−" : "+"}
              {formatPrice(Math.abs(gap))})
            </span>
          )}
        </p>
      </div>
      <div className="col-span-2">
        <AddToComparison id={p.id} ids={ids} title={p.title} />
      </div>
    </li>
  );
}
