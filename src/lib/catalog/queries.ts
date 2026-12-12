/**
 * Cached catalog reads (Cache Components). Every function is tagged so admin writes can
 * invalidate them: `catalog` (everything), `product:<slug>`, `category:<slug>`.
 * Online and store modes read the same cached data.
 */
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prismaCatalog as repo } from "./repository";
import type { ProductQuery } from "./types";

export const CATALOG_TAG = "catalog";

export async function getCategories() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.listCategories();
}

export async function getCategory(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG, `category:${slug}`);
  cacheLife("hours");
  return repo.getCategory(slug);
}

export async function getProducts(query: ProductQuery) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.listProducts(query);
}

export async function getProduct(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG, `product:${slug}`);
  cacheLife("hours");
  return repo.getProductBySlug(slug);
}

export async function getCollections(kind?: "ROOM" | "PROJECT") {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.listCollections(kind);
}

export async function getCollection(slug: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.getCollection(slug);
}

export async function getStore() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("days");
  return repo.getStore();
}

export async function getProductSlugs() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.listProductSlugs();
}

export async function getImageCredits() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  return repo.listImageCredits();
}
