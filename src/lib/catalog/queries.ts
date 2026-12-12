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

/**
 * Search documents for the in-process engine (src/lib/search). Invalidated with the catalog.
 * `version` is fixed when the cache entry is filled, so callers can memoise work derived from the documents
 * (each call returns a fresh deserialised array, which cannot be used as a memo key).
 */
export async function getSearchDocuments() {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");
  const docs = await repo.listSearchDocuments();
  return { version: `${Date.now()}-${docs.length}`, docs };
}
