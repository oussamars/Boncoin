/** Editorial (non-product) imagery selected through scripts/images, with provenance. */
import images from "../../prisma/seed-data/images.json";
import type { CatalogImage } from "./catalog/types";

type Raw = { url: string; alt: string; width?: number; height?: number; provenance?: Record<string, string> };

function toImage(raw: Raw | undefined): CatalogImage | null {
  if (!raw) return null;
  return {
    url: raw.url,
    alt: raw.alt,
    width: raw.width ?? null,
    height: raw.height ?? null,
    credit: raw.provenance ? { source: raw.provenance.source, author: raw.provenance.author, authorUrl: raw.provenance.authorUrl, pageUrl: raw.provenance.pageUrl, license: raw.provenance.license } : null,
  };
}

export const heroImage = toImage((images.editorial as Record<string, Raw>)["hero"]);
