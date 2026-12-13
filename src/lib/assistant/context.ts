import "server-only";
import { getProduct, getSearchDocuments } from "@/lib/catalog/queries";
import { searchCatalog } from "@/lib/search/server";

/** Catalogue data an answer may use: on-sale products only, read through the cached catalogue queries. */
export async function loadContext(productId: string | null) {
  const { docs } = await getSearchDocuments();
  const slug = productId ? docs.find((d) => d.card.id === productId)?.card.slug : undefined;
  const product = slug ? await getProduct(slug) : null;
  return { docs, product, search: (q: string, limit: number) => searchCatalog(q, limit), productBySlug: getProduct };
}
