import type { ProductCardData, SortKey } from "./types";

const stockRank = (c: ProductCardData) => (c.stock.status === "out" ? 1 : 0);

/**
 * Listing order. "pertinence" on a listing = available first, then with photo, then curated SKU order.
 * Search pages keep the engine's relevance order instead (pass `relevance: true`).
 */
export function sortCards(cards: ProductCardData[], sort: SortKey = "pertinence", relevance = false): ProductCardData[] {
  if (sort === "pertinence" && relevance) return cards;
  return cards.toSorted((a, b) => {
    switch (sort) {
      case "prix-croissant":
        return a.priceMinor - b.priceMinor;
      case "prix-decroissant":
        return b.priceMinor - a.priceMinor;
      case "nouveautes":
        return Number(b.isNew) - Number(a.isNew) || stockRank(a) - stockRank(b);
      default:
        return stockRank(a) - stockRank(b) || Number(!!b.image) - Number(!!a.image) || a.sku.localeCompare(b.sku);
    }
  });
}
