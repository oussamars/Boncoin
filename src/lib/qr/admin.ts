import "server-only";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db";
import { normalize } from "@/lib/search/normalize";
import { QR_ALPHABET, QR_CODE_LENGTH } from "./code";

/** Label management for the admin (callers check the session). Scans are recorded events, not estimates. */

export async function listLabels(q?: string) {
  // Accent-insensitive on code, reference and title, filtered here: the demo has about one label per product.
  const term = q?.trim() ? normalize(q) : "";
  const all = await prisma.qRCode.findMany({
    include: { product: { select: { id: true, sku: true, title: true, status: true, priceMinor: true } }, _count: { select: { events: { where: { type: "QR_SCAN" } } } } },
    orderBy: [{ product: { sku: "asc" } }, { createdAt: "asc" }],
  });
  const labels = term ? all.filter((l) => normalize(`${l.code} ${l.product.sku} ${l.product.title}`).includes(term)) : all;
  return labels.map((l) => ({
    code: l.code,
    label: l.label,
    active: l.active,
    product: l.product,
    scans: l._count.events,
  }));
}
export type AdminLabel = Awaited<ReturnType<typeof listLabels>>[number];

export function findProductBySku(sku: string) {
  return prisma.product.findUnique({ where: { sku: sku.trim().toUpperCase() }, select: { id: true, sku: true, title: true, status: true } });
}

const randomCode = () => Array.from({ length: QR_CODE_LENGTH }, () => QR_ALPHABET[randomInt(QR_ALPHABET.length)]).join("");

/** A new label with a random code (never reused: a collision draws again). */
export async function createLabel(productId: string, sku: string) {
  const store = await prisma.store.findFirst({ select: { id: true } });
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode();
    if (await prisma.qRCode.findUnique({ where: { code }, select: { id: true } })) continue;
    await prisma.qRCode.create({ data: { code, productId, storeId: store?.id, label: `Étiquette ${sku}` } });
    return code;
  }
  throw new Error("Impossible de tirer un code libre");
}

/** Points a printed label to another product: the label keeps its code and scan history. */
/** False when the label no longer exists (removed in another tab, or a reseed). */
export async function remapLabel(code: string, productId: string, sku: string) {
  return (await prisma.qRCode.updateMany({ where: { code }, data: { productId, label: `Étiquette ${sku}` } })).count === 1;
}

export async function setLabelActive(code: string, active: boolean) {
  return (await prisma.qRCode.updateMany({ where: { code }, data: { active } })).count === 1;
}

export function labelProduct(code: string) {
  return prisma.qRCode.findUnique({ where: { code }, select: { code: true, active: true, product: { select: { sku: true, title: true, priceMinor: true } } } });
}
