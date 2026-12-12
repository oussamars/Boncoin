import "server-only";
import { prisma } from "@/lib/db";

export interface QrLabel {
  id: string;
  active: boolean;
  /** Null when the product is not on sale (draft or archived): the label then falls back like an inactive one. */
  productSlug: string | null;
  productId: string;
  storeSlug: string | null;
}

/**
 * Resolves a printed code at scan time (never cached: a deactivation or a new mapping applies at once).
 * Labels point to the product id, so the current slug is used even after a rename.
 */
export async function findQrLabel(code: string): Promise<QrLabel | null> {
  const qr = await prisma.qRCode.findUnique({
    where: { code },
    select: { id: true, active: true, productId: true, product: { select: { slug: true, status: true } }, store: { select: { slug: true } } },
  });
  if (!qr) return null;
  return {
    id: qr.id,
    active: qr.active,
    productId: qr.productId,
    productSlug: qr.product.status === "ACTIVE" ? qr.product.slug : null,
    storeSlug: qr.store?.slug ?? null,
  };
}
