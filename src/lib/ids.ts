import { z } from "zod";

/**
 * Record IDs. Demo records get deterministic IDs derived from their SKU or slug, so a reseed keeps
 * favorites, carts and QR mappings valid. IDs created later by the app (cuid) also match `idSchema`.
 */
export const idSchema = z.string().regex(/^[a-z0-9_-]{3,40}$/i);

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");

export const demoIds = {
  product: (sku: string) => `p_${clean(sku)}`,
  variant: (productSku: string, suffix: string) => `v_${clean(productSku)}_${clean(suffix)}`,
  category: (slug: string) => `c_${slug}`,
  collection: (slug: string) => `col_${slug}`,
  store: (key: string) => `s_${key}`,
  qr: (code: string) => `qr_${code.toLowerCase()}`,
};
