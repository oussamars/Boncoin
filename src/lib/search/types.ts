import type { Attributes } from "@/lib/catalog/attributes";
import type { ProductCardData } from "@/lib/catalog/types";

/** Everything the search engine reads about a product (built server-side from the catalog). */
export interface SearchDocument {
  card: ProductCardData;
  attributes: Attributes;
  attributeSet: string | null;
  tags: string[];
  /** Every category the product is listed in, with parents (no duplicate products across categories). */
  categories: { slug: string; name: string }[];
  /** Product SKU and variant SKUs. */
  skus: string[];
  /** Variant option values ("Noir", "200 × 290 cm"), so a colour or size sold as a variant is findable. */
  variantOptions: string[];
}

/** A numeric attribute constraint parsed from the query ("9 kg", "de 7 à 9 kg", "moins de 300 L"). */
export interface AttributeFilter {
  /** Matches when ANY of these attributes is within [min, max]. */
  keys: string[];
  /** Bounds, tolerance included for an exact value; null = open. */
  min: number | null;
  max: number | null;
  /** The exact value asked for, when there was one (also matched against variant sizes). */
  value: number | null;
  unit: string;
  /** Customer-facing label, e.g. "Capacité : 9 kg". */
  label: string;
}

export interface ParsedQuery {
  /** The original text, trimmed. */
  raw: string;
  /** Text left once budget, capacity and SKU expressions are removed. */
  text: string;
  /** Normalised tokens of `text`, without stopwords. */
  tokens: string[];
  minPriceMinor: number | null;
  maxPriceMinor: number | null;
  attributes: AttributeFilter[];
  /** Normalised SKU (e.g. "BC-0034") when the query contains one. */
  sku: string | null;
  /** Parts of the query understood but not usable as filters (e.g. "5 personnes"), shown to the customer. */
  ignored: string[];
  /** "pas cher", "moins cher": the customer asked for the cheapest first. */
  cheapestFirst: boolean;
}

export interface SearchHit {
  product: ProductCardData;
  /** The indexed document (attributes, categories), for filters. */
  doc: SearchDocument;
  score: number;
  /** How the best match was obtained, for debugging and tests. */
  match: "sku" | "exact" | "synonym" | "fuzzy" | "filter";
}

export interface SearchResult {
  parsed: ParsedQuery;
  hits: SearchHit[];
  /** Matching products before `limit` was applied. */
  total: number;
  /** Matches before price and attribute filters: lets the UI suggest removing a filter. */
  countWithoutFilters: number;
}
