/**
 * Step 3 of image curation: turn selections + cached Unsplash metadata into prisma/seed-data/images.json
 * (URL, size, alt and full provenance). Then run `npm run db:seed`.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collections } from "../../prisma/seed-data/collections";
import { products } from "../../prisma/seed-data/products";
import type { Candidate } from "./search";
import { selections } from "./selections";

const cache: Record<string, { candidates: Candidate[] }> = JSON.parse(
  readFileSync(join(__dirname, ".cache/candidates.json"), "utf8"),
);
const out = { products: {} as Record<string, unknown[]>, categories: {}, collections: {} as Record<string, unknown>, editorial: {} as Record<string, unknown> };

const titles = new Map<string, string>([
  ...products.map((p) => [`product:${p.slug}`, `${p.title}, photo d'illustration`] as [string, string]),
  ...collections.map((c) => [`collection:${c.slug}`, `${c.title} : ambiance d'inspiration`] as [string, string]),
  ["editorial:hero", "Salon lumineux avec canapé, table basse ronde et olivier en pot"],
]);

function toImage(target: string, [key, index]: [string, number]) {
  const c = cache[key]?.candidates[index];
  if (!c) throw new Error(`Selection ${key}#${index} for ${target} is not in the cache`);
  // Strip resizing params; keep ixid (Unsplash attribution tracking).
  const url = new URL(c.raw);
  for (const k of [...url.searchParams.keys()]) if (k !== "ixid" && k !== "ixlib") url.searchParams.delete(k);
  return {
    url: url.toString(),
    alt: titles.get(target) ?? c.alt ?? "",
    width: c.width,
    height: c.height,
    color: c.color,
    provenance: {
      source: "unsplash",
      photoId: c.id,
      author: c.author,
      authorUrl: c.authorUrl,
      pageUrl: c.pageUrl,
      license: "Unsplash License",
      licenseUrl: "https://unsplash.com/license",
      downloadLocation: c.downloadLocation,
    },
  };
}

for (const [target, picks] of Object.entries(selections)) {
  const [kind, slug] = target.split(":");
  const images = picks.map((p) => toImage(target, p));
  if (kind === "product") {
    if (!products.some((p) => p.slug === slug)) throw new Error(`Unknown product ${slug}`);
    out.products[slug] = images;
  } else if (kind === "collection") out.collections[slug] = images[0];
  else if (kind === "editorial") out.editorial[slug] = images[0];
}

writeFileSync(join(__dirname, "../../prisma/seed-data/images.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`images.json: ${Object.keys(out.products).length}/${products.length} products, ${Object.keys(out.collections).length} collections, ${Object.keys(out.editorial).length} editorial.`);
