/** Server entry point: builds (and memoises) the index over the cached catalog documents. */
import "server-only";
import { getSearchDocuments } from "@/lib/catalog/queries";
import { buildIndex, search, type SearchIndex } from "./engine";
import { suggest } from "./suggest";

// Rebuilt only when the cached documents change (new cache entry = new version), not on every request.
let memo: { version: string; index: SearchIndex } | null = null;

async function currentIndex() {
  const { version, docs } = await getSearchDocuments();
  if (memo?.version !== version) memo = { version, index: buildIndex(docs) };
  return memo.index;
}

export async function searchCatalog(query: string, limit?: number) {
  return search(await currentIndex(), query, limit);
}

export async function suggestCatalog(query: string) {
  return suggest(await currentIndex(), query);
}
