/**
 * Phase 1 search: for the query or one of its synonym variants, every token must prefix-match a token of the product text (title, brand,
 * category, summary, SKU). Phase 2 replaces this with synonyms, typo tolerance and budget parsing.
 */
import type { ProductCardData } from "@/lib/catalog/types";
import { normalize, tokenize } from "./normalize";
import { expandQuery } from "./synonyms";

export function basicSearch(products: ProductCardData[], query: string): ProductCardData[] {
  const variants = expandQuery(normalize(query)).filter((v) => v.length);
  if (!variants.length) return [];
  return products
    .map((p) => {
      const haystack = tokenize([p.title, p.brand ?? "", p.category.name, p.summary, p.sku, p.subtitle ?? ""].join(" "));
      const title = normalize(p.title);
      const matching = variants.filter((q) => q.every((t) => haystack.some((h) => h.startsWith(t))));
      const matches = matching.length > 0;
      const score =
        (normalize(p.sku) === normalize(query) ? 100 : 0) +
        Math.max(0, ...matching.map((q) => q.filter((t) => title.includes(t)).length * 2));
      return { p, matches, score };
    })
    .filter((r) => r.matches)
    .sort((a, b) => b.score - a.score)
    .map((r) => r.p);
}
