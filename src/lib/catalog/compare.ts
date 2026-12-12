/**
 * Side-by-side comparison, computed in code (never estimated): aligned spec rows, differences, and price gaps
 * in centimes. Products of different kinds are not forced into one spec table: only general rows are compared
 * and the page explains why.
 */
import { ATTRIBUTE_SETS, isAttributeSet, specRows } from "./attributes";
import type { ProductCardData, StockInfo } from "./types";
import type { SearchDocument } from "@/lib/search/types";

export interface CompareRow {
  key: string;
  label: string;
  /** One per product, in column order; null = not communicated. */
  values: (string | null)[];
  /** The known values are not all the same (or some are unknown). */
  differs: boolean;
  help?: string;
}

export interface Comparison {
  products: ProductCardData[];
  /** All products share one attribute set, so their specifications are compared. */
  sameKind: boolean;
  /** When kinds differ: one entry per kind, to offer "compare only these". */
  kinds: { label: string; ids: string[] }[];
  /**
   * Price gap to the cheapest compared product, in centimes (0 for the cheapest, ties included). Null when a gap
   * would mislead: products of different kinds, or a price that depends on the chosen version.
   */
  priceGaps: number[] | null;
  /** At least one product's price depends on the chosen version. */
  priceVaries: boolean;
  rows: CompareRow[];
}

export const hasPriceRange = (p: ProductCardData) => p.maxPriceMinor > p.priceMinor;

const stockText = (s: StockInfo) => (s.status === "out" ? "Épuisé" : s.status === "low" ? `Plus que ${s.quantity} en stock` : "En stock");

function row(key: string, label: string, values: (string | null)[], help?: string): CompareRow {
  return { key, label, values, differs: new Set(values.map((v) => v ?? "\u0000")).size > 1, help };
}

export function buildComparison(docs: SearchDocument[]): Comparison {
  const products = docs.map((d) => d.card);
  const min = Math.min(...products.map((p) => p.priceMinor));
  const kindsMap = new Map<string, { label: string; ids: string[] }>();
  for (const d of docs) {
    const k = d.attributeSet ?? `none:${d.card.category.slug}`;
    const entry = kindsMap.get(k) ?? { label: d.card.category.name, ids: [] };
    entry.ids.push(d.card.id);
    kindsMap.set(k, entry);
  }
  const sameKind = kindsMap.size === 1 && isAttributeSet(docs[0]?.attributeSet);
  const priceVaries = products.some(hasPriceRange);

  const rows: CompareRow[] = [row("stock", "Disponibilité", products.map((p) => stockText(p.stock)))];
  if (products.some((p) => p.brand)) rows.push(row("brand", "Marque", products.map((p) => p.brand)));
  if (!sameKind) rows.push(row("category", "Rayon", products.map((p) => p.category.name)));
  if (sameKind) {
    const set = docs[0].attributeSet!;
    const specs = docs.map((d) => specRows(set, d.attributes));
    for (const key of ATTRIBUTE_SETS[set as keyof typeof ATTRIBUTE_SETS].keys) {
      const values = specs.map((s) => s.find((r) => r.key === key)?.value ?? null);
      // A row nobody communicates says nothing; a row with some unknowns is kept and marked as such.
      if (values.every((v) => v === null)) continue;
      const first = specs.flatMap((s) => s.filter((r) => r.key === key))[0];
      rows.push(row(key, first.label, values, first.help));
    }
  }
  return {
    products,
    sameKind,
    kinds: sameKind ? [] : [...kindsMap.values()],
    priceGaps: sameKind && !priceVaries ? products.map((p) => p.priceMinor - min) : null,
    priceVaries,
    rows,
  };
}

/**
 * "Moins cher" and "Un cran au-dessus": the closest product of the same kind and category below the cheapest
 * compared price, and above the most expensive one. Sold-out products are not suggested.
 */
export function compareAlternatives(all: SearchDocument[], compared: SearchDocument[]) {
  if (!compared.length) return { cheaper: null, upgrade: null };
  const set = compared[0].attributeSet;
  if (compared.some((d) => d.attributeSet !== set)) return { cheaper: null, upgrade: null };
  const ids = new Set(compared.map((d) => d.card.id));
  const categories = new Set(compared.map((d) => d.card.category.slug));
  const pool = all.filter((d) => !ids.has(d.card.id) && d.attributeSet === set && categories.has(d.card.category.slug) && d.card.stock.status !== "out");
  const min = Math.min(...compared.map((d) => d.card.priceMinor));
  const max = Math.max(...compared.map((d) => d.card.priceMinor));
  const cheaper = pool.filter((d) => d.card.priceMinor < min).sort((a, b) => b.card.priceMinor - a.card.priceMinor)[0]?.card ?? null;
  const upgrade = pool.filter((d) => d.card.priceMinor > max).sort((a, b) => a.card.priceMinor - b.card.priceMinor)[0]?.card ?? null;
  return { cheaper, upgrade };
}
