/**
 * Autocomplete suggestions: a few products and the categories they belong to, from the same engine as the
 * search page (so a suggestion never contradicts the results page). Only the fields a suggestion displays.
 */
import { search, type SearchIndex } from "./engine";
import { NO_SUGGESTIONS, SUGGEST_MIN_CHARS, type CategorySuggestion, type Suggestions } from "./suggest-types";

export { SUGGEST_MIN_CHARS, NO_SUGGESTIONS, type Suggestions };

const MAX_PRODUCTS = 5;
const MAX_CATEGORIES = 3;

export function suggest(index: SearchIndex, query: string): Suggestions {
  if (query.trim().length < SUGGEST_MIN_CHARS) return NO_SUGGESTIONS;
  const outcome = search(index, query);
  // Approximate matches are fine on the results page (explained there) but too noisy for a dropdown.
  if (outcome.approximate) return NO_SUGGESTIONS;
  const categories = new Map<string, CategorySuggestion>();
  for (const { product } of outcome.hits) {
    const c = categories.get(product.category.slug) ?? { slug: product.category.slug, name: product.category.name, count: 0 };
    c.count++;
    categories.set(c.slug, c);
  }
  return {
    total: outcome.total,
    products: outcome.hits.slice(0, MAX_PRODUCTS).map(({ product: p }) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      priceMinor: p.priceMinor,
      fromPrice: p.maxPriceMinor > p.priceMinor,
      categoryName: p.category.name,
      image: p.image ? { url: p.image.url, alt: p.image.alt } : null,
    })),
    categories: [...categories.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "fr")).slice(0, MAX_CATEGORIES),
  };
}
