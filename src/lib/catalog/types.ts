/** Domain types returned by the catalog layer. Plain serialisable objects (safe for 'use cache'). */
import type { Attributes, SpecRow } from "./attributes";

export interface ImageCredit {
  source: string;
  author?: string;
  authorUrl?: string;
  pageUrl?: string;
  license?: string;
}

export interface CatalogImage {
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  credit: ImageCredit | null;
}

export type StockStatus = "in" | "low" | "out";

export interface StockInfo {
  status: StockStatus;
  quantity: number;
}

export interface ProductCardData {
  id: string;
  slug: string;
  sku: string;
  title: string;
  subtitle: string | null;
  brand: string | null;
  priceMinor: number;
  /** Highest variant price when variants differ ("à partir de" display). */
  maxPriceMinor: number;
  /** Product base price; variants without their own price use it. */
  basePriceMinor: number;
  /** Set only when the displayed (lowest) price is the discounted base price. */
  compareAtMinor: number | null;
  image: CatalogImage | null;
  summary: string;
  stock: StockInfo;
  isNew: boolean;
  isDemo: boolean;
  category: { slug: string; name: string };
  variantCount: number;
}

export interface VariantData {
  id: string;
  sku: string;
  title: string;
  options: Record<string, string>;
  priceMinor: number;
  stock: StockInfo;
}

export interface ProductDetailData extends ProductCardData {
  description: string;
  tags: string[];
  attributeSet: string | null;
  attributes: Attributes;
  specs: SpecRow[];
  images: CatalogImage[];
  variants: VariantData[];
  categoryPath: { slug: string; name: string }[];
  location: { zone: string; verified: boolean } | null;
  similar: ProductCardData[];
  complementary: ProductCardData[];
  upgrade: ProductCardData | null;
  updatedAt: string;
}

export interface CategoryData {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  isPro: boolean;
  image: CatalogImage | null;
  productCount: number;
  parent: { slug: string; name: string } | null;
  children: { slug: string; name: string; productCount: number }[];
}

/** The slice of a category that client navigation needs (keeps the RSC payload small on every page). */
export type NavCategory = Pick<CategoryData, "slug" | "name" | "isPro" | "productCount" | "children">;

export interface CollectionData {
  slug: string;
  kind: "ROOM" | "PROJECT";
  title: string;
  description: string;
  image: CatalogImage | null;
  productCount: number;
}

export interface StoreData {
  slug: string;
  name: string;
  address: string;
  city: string;
  phones: string[];
  verified: boolean;
}

export type SortKey = "pertinence" | "prix-croissant" | "prix-decroissant" | "nouveautes";

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "pertinence", label: "Pertinence" },
  { value: "prix-croissant", label: "Prix croissant" },
  { value: "prix-decroissant", label: "Prix décroissant" },
  { value: "nouveautes", label: "Nouveautés" },
];

export interface ProductQuery {
  categorySlug?: string;
  collectionSlug?: string;
  onlyNew?: boolean;
  onlyDiscounted?: boolean;
  sort?: SortKey;
  limit?: number;
}

export interface CartLineData {
  variantId: string;
  variantTitle: string;
  sku: string;
  unitPriceMinor: number;
  stock: StockInfo;
  product: ProductCardData;
}
