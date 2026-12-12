import "server-only";
import type { ProductStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { normalize } from "@/lib/search/normalize";

/**
 * Admin reads and writes, uncached (the admin always sees the database). Callers check the admin session first.
 * Writes are followed by updateTag(CATALOG_TAG) in the server action so both shopping modes reflect them.
 */

export interface AdminProductRow {
  id: string;
  sku: string;
  slug: string;
  title: string;
  status: ProductStatus;
  priceMinor: number;
  compareAtMinor: number | null;
  imageUrl: string | null;
  category: string;
  stock: number;
  variantCount: number;
  updatedAt: Date;
}

export async function listAdminProducts(filter: { q?: string; status?: ProductStatus }): Promise<AdminProductRow[]> {
  // Accent-insensitive ("refrig" finds "Réfrigérateur"), filtered here: the demo catalogue is small.
  const q = filter.q?.trim() ? normalize(filter.q) : "";
  const all = await prisma.product.findMany({
    where: { status: filter.status },
    include: {
      images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
      primaryCategory: { select: { name: true } },
      variants: { select: { inventory: { select: { quantity: true } } } },
    },
    orderBy: { sku: "asc" },
  });
  const rows = q ? all.filter((p) => normalize(`${p.title} ${p.sku}`).includes(q)) : all;
  return rows.map((p) => ({
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    title: p.title,
    status: p.status,
    priceMinor: p.priceMinor,
    compareAtMinor: p.compareAtMinor,
    imageUrl: p.images[0]?.url ?? null,
    category: p.primaryCategory.name,
    stock: p.variants.reduce((n, v) => n + v.inventory.reduce((m, i) => m + i.quantity, 0), 0),
    variantCount: p.variants.length,
    updatedAt: p.updatedAt,
  }));
}

export async function getAdminProduct(id: string) {
  const p = await prisma.product.findUnique({
    where: { id },
    include: {
      primaryCategory: { select: { id: true, name: true, attributeSet: true } },
      images: { orderBy: { sortOrder: "asc" }, select: { id: true, url: true, alt: true } },
      variants: { orderBy: { sortOrder: "asc" }, include: { inventory: { select: { storeId: true, quantity: true } } } },
    },
  });
  if (!p) return null;
  // Stock is shown and saved for the same store (the demo has one), never a total across stores.
  const store = await prisma.store.findFirst({ select: { id: true }, orderBy: { id: "asc" } });
  // Only categories of the same kind: the product's characteristics must stay valid where it is moved.
  const categories = await prisma.category.findMany({
    where: { parentId: { not: null }, attributeSet: p.primaryCategory.attributeSet },
    select: { id: true, name: true, parent: { select: { name: true } } },
    orderBy: [{ parent: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });
  return {
    id: p.id,
    sku: p.sku,
    slug: p.slug,
    title: p.title,
    subtitle: p.subtitle,
    status: p.status,
    priceMinor: p.priceMinor,
    compareAtMinor: p.compareAtMinor,
    isDemo: p.isDemo,
    updatedAt: p.updatedAt,
    categoryId: p.primaryCategory.id,
    categories: categories.map((c) => ({ id: c.id, label: c.parent ? `${c.parent.name} › ${c.name}` : c.name })),
    images: p.images,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      title: v.title,
      ownPriceMinor: v.priceMinor,
      stock: v.inventory.find((i) => i.storeId === store?.id)?.quantity ?? 0,
    })),
    storeId: store?.id ?? null,
  };
}
export type AdminProduct = NonNullable<Awaited<ReturnType<typeof getAdminProduct>>>;

export interface ProductUpdate {
  title: string;
  subtitle: string | null;
  status: ProductStatus;
  priceMinor: number;
  compareAtMinor: number | null;
  categoryId: string;
  /** Stock per variant id, at `storeId` (the store the form showed). */
  stock: Record<string, number>;
  storeId: string;
}

/** One transaction: fields, primary category (kept among the product's categories) and stock. */
export async function updateAdminProduct(id: string, u: ProductUpdate) {
  await prisma.$transaction(async (tx) => {
    const before = await tx.product.findUniqueOrThrow({ where: { id }, select: { primaryCategoryId: true } });
    await tx.product.update({
      where: { id },
      data: { title: u.title, subtitle: u.subtitle, status: u.status, priceMinor: u.priceMinor, compareAtMinor: u.compareAtMinor, primaryCategoryId: u.categoryId },
    });
    if (before.primaryCategoryId !== u.categoryId) {
      await tx.productCategory.deleteMany({ where: { productId: id, categoryId: before.primaryCategoryId } });
      await tx.productCategory.upsert({
        where: { productId_categoryId: { productId: id, categoryId: u.categoryId } },
        create: { productId: id, categoryId: u.categoryId },
        update: {},
      });
    }
    for (const [variantId, quantity] of Object.entries(u.stock)) {
      await tx.inventory.upsert({
        where: { variantId_storeId: { variantId, storeId: u.storeId } },
        create: { variantId, storeId: u.storeId, quantity },
        update: { quantity },
      });
    }
  });
}

/** Moves a photo one place up or down (the first one is the product's main photo). */
export async function moveAdminImage(productId: string, imageId: string, direction: "up" | "down") {
  await prisma.$transaction(async (tx) => {
    const images = await tx.productImage.findMany({ where: { productId }, orderBy: { sortOrder: "asc" }, select: { id: true } });
    const i = images.findIndex((img) => img.id === imageId);
    const j = direction === "up" ? i - 1 : i + 1;
    if (i < 0 || j < 0 || j >= images.length) return;
    [images[i], images[j]] = [images[j], images[i]];
    for (const [sortOrder, img] of images.entries()) await tx.productImage.update({ where: { id: img.id }, data: { sortOrder } });
  });
}
