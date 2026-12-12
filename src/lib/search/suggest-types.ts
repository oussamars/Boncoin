/** Autocomplete contract shared by the API and the browser (no engine code, safe for client bundles). */
export const SUGGEST_MIN_CHARS = 2;

export interface ProductSuggestion {
  id: string;
  slug: string;
  title: string;
  priceMinor: number;
  /** True when variants have different prices ("à partir de"). */
  fromPrice: boolean;
  categoryName: string;
  image: { url: string; alt: string } | null;
}

export interface CategorySuggestion {
  slug: string;
  name: string;
  /** Matching products in this category. */
  count: number;
}

export interface Suggestions {
  products: ProductSuggestion[];
  categories: CategorySuggestion[];
  /** Matching products in total, for "Voir les N résultats". */
  total: number;
}

export const NO_SUGGESTIONS: Suggestions = { products: [], categories: [], total: 0 };
