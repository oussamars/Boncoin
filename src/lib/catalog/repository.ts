import "server-only";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { specRows, summarize, type Attributes } from "./attributes";
import type { SearchDocument } from "@/lib/search/types";
import type {
  CatalogImage,
  CategoryData,
  CollectionData,
  ImageCredit,
  ProductCardData,
  ProductDetailData,
  ProductQuery,
  CartLineData,
  StockInfo,
  StoreData,
} from "./types";

/**
 * Catalog repository. Today it is backed by the demo PostgreSQL database; a Shopify or ERP
 * implementation can provide the same methods later (see ADR-001).
 */
export interface CatalogRepository {
  listCategories(): Promise<CategoryData[]>;
  getCategory(slug: string): Promise<CategoryData | null>;
  listProducts(query: ProductQuery): Promise<ProductCardData[]>;
  getProductBySlug(slug: string): Promise<ProductDetailData | null>;
  listCollections(kind?: "ROOM" | "PROJECT"): Promise<CollectionData[]>;
  getCollection(slug: string): Promise<CollectionData | null>;
  getStore(): Promise<StoreData | null>;
  listProductSlugs(): Promise<string[]>;
  listProductsByIds(ids: string[]): Promise<ProductCardData[]>;
  getCartLines(variantIds: string[]): Promise<CartLineData[]>;
  findBySku(sku: string): Promise<{ slug: string } | null>;
  listImageCredits(): Promise<{ title: string; slug: string; credit: ImageCredit | null }[]>;
  /** Everything the search engine indexes, for active products. */
  listSearchDocuments(): Promise<SearchDocument[]>;
}

export const LOW_STOCK_THRESHOLD = 3;

export function stockInfo(quantity: number): StockInfo {
  if (quantity <= 0) return { status: "out", quantity: 0 };
  if (quantity <= LOW_STOCK_THRESHOLD) return { status: "low", quantity };
  return { status: "in", quantity };
}

function credit(json: unknown): ImageCredit | null {
  if (!json || typeof json !== "object") return null;
  const c = json as Record<string, unknown>;
  const str = (k: string) => (typeof c[k] === "string" ? (c[k] as string) : undefined);
  return { source: str("source") ?? "inconnue", author: str("author"), authorUrl: str("authorUrl"), pageUrl: str("pageUrl"), license: str("license") };
}

const cardInclude = {
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
  variants: { include: { inventory: true }, orderBy: { sortOrder: "asc" } },
  primaryCategory: { select: { slug: true, name: true, attributeSet: true } },
} satisfies Prisma.ProductInclude;

type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

function toImage(img: { url: string; alt: string; width: number | null; height: number | null; provenance: unknown }): CatalogImage {
  return { url: img.url, alt: img.alt, width: img.width, height: img.height, credit: credit(img.provenance) };
}

function toCard(p: CardRow): ProductCardData {
  const prices = p.variants.map((v) => v.priceMinor ?? p.priceMinor);
  const minPrice = prices.length ? Math.min(...prices) : p.priceMinor;
  const quantity = p.variants.reduce((sum, v) => sum + v.inventory.reduce((s, i) => s + i.quantity, 0), 0);
  return {
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    title: p.title,
    subtitle: p.subtitle,
    brand: p.brand,
    priceMinor: minPrice,
    maxPriceMinor: prices.length ? Math.max(...prices) : p.priceMinor,
    basePriceMinor: p.priceMinor,
    // A discount is shown only against the price it belongs to (the base price), never a cheaper variant's.
    compareAtMinor: minPrice === p.priceMinor && p.compareAtMinor && p.compareAtMinor > p.priceMinor ? p.compareAtMinor : null,
    image: p.images[0] ? toImage(p.images[0]) : null,
    summary: summarize(p.primaryCategory.attributeSet, p.attributes as Attributes),
    stock: stockInfo(quantity),
    isNew: !!p.newUntil && p.newUntil.getTime() > Date.now(),
    isDemo: p.isDemo,
    category: { slug: p.primaryCategory.slug, name: p.primaryCategory.name },
    variantCount: p.variants.length,
  };
}

function sortCards(cards: ProductCardData[], sort: ProductQuery["sort"] = "pertinence"): ProductCardData[] {
  const stockRank = (c: ProductCardData) => (c.stock.status === "out" ? 1 : 0);
  return cards.toSorted((a, b) => {
    switch (sort) {
      case "prix-croissant":
        return a.priceMinor - b.priceMinor;
      case "prix-decroissant":
        return b.priceMinor - a.priceMinor;
      case "nouveautes":
        return Number(b.isNew) - Number(a.isNew) || stockRank(a) - stockRank(b);
      default:
        // Available items first, then products with photos, then curated SKU order.
        return stockRank(a) - stockRank(b) || Number(!!b.image) - Number(!!a.image) || a.sku.localeCompare(b.sku);
    }
  });
}

async function countByCategory(): Promise<Map<string, number>> {
  const rows = await prisma.productCategory.groupBy({
    by: ["categoryId"],
    where: { product: { status: "ACTIVE" } },
    _count: { productId: true },
  });
  return new Map(rows.map((r) => [r.categoryId, r._count.productId]));
}

export const prismaCatalog: CatalogRepository = {
  async listCategories() {
    const [cats, counts] = await Promise.all([
      prisma.category.findMany({
        where: { parentId: null },
        orderBy: { sortOrder: "asc" },
        include: { children: { orderBy: { sortOrder: "asc" } } },
      }),
      countByCategory(),
    ]);
    const inTree = (id: string): Prisma.ProductWhereInput => ({
      status: "ACTIVE",
      categories: { some: { category: { OR: [{ id }, { parentId: id }] } } },
    });
    const [totals, covers] = await Promise.all([
      Promise.all(cats.map((c) => prisma.product.count({ where: inTree(c.id) }))),
      // Tile image fallback: the photo of a real product from the category (never a generic image).
      Promise.all(
        cats.map((c) =>
          prisma.productImage.findFirst({
            where: { sortOrder: 0, product: inTree(c.id) },
            orderBy: { product: { sku: "asc" } },
          }),
        ),
      ),
    ]);
    return cats.map((c, index) => {
      const children = c.children.map((ch) => ({ slug: ch.slug, name: ch.name, productCount: counts.get(ch.id) ?? 0 }));
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        isPro: c.isPro,
        image: c.imageUrl
          ? { url: c.imageUrl, alt: c.imageAlt ?? c.name, width: null, height: null, credit: credit(c.imageCredit) }
          : covers[index]
            ? toImage(covers[index])
            : null,
        // Distinct products across the subtree (cross-listed products counted once).
        productCount: totals[index],
        parent: null,
        children,
      };
    });
  },

  async getCategory(slug) {
    const c = await prisma.category.findUnique({
      where: { slug },
      include: { parent: true, children: { orderBy: { sortOrder: "asc" } } },
    });
    if (!c) return null;
    const counts = await countByCategory();
    const total = await prisma.product.count({
      where: { status: "ACTIVE", categories: { some: { category: { OR: [{ id: c.id }, { parentId: c.id }] } } } },
    });
    return {
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      isPro: c.isPro,
      image: c.imageUrl ? { url: c.imageUrl, alt: c.imageAlt ?? c.name, width: null, height: null, credit: credit(c.imageCredit) } : null,
      productCount: total,
      parent: c.parent ? { slug: c.parent.slug, name: c.parent.name } : null,
      children: c.children.map((ch) => ({ slug: ch.slug, name: ch.name, productCount: counts.get(ch.id) ?? 0 })),
    };
  },

  async listProducts(query) {
    const where: Prisma.ProductWhereInput = { status: "ACTIVE" };
    if (query.categorySlug) {
      where.categories = {
        some: { category: { OR: [{ slug: query.categorySlug }, { parent: { slug: query.categorySlug } }] } },
      };
    }
    if (query.collectionSlug) where.collections = { some: { collection: { slug: query.collectionSlug } } };
    if (query.onlyNew) where.newUntil = { gt: new Date() };
    if (query.onlyDiscounted) where.compareAtMinor = { not: null };
    const rows = await prisma.product.findMany({ where, include: cardInclude });
    const cards = rows.map(toCard);
    // toCard drops a discount that does not apply to the displayed price; keep promotions consistent with it.
    const sorted = sortCards(query.onlyDiscounted ? cards.filter((c) => c.compareAtMinor !== null) : cards, query.sort);
    return query.limit ? sorted.slice(0, query.limit) : sorted;
  },

  async getProductBySlug(slug) {
    const p = await prisma.product.findUnique({
      where: { slug },
      include: {
        ...cardInclude,
        images: { orderBy: { sortOrder: "asc" } },
        primaryCategory: { select: { slug: true, name: true, attributeSet: true, parent: { select: { slug: true, name: true } } } },
        locations: { take: 1 },
        related: {
          orderBy: { sortOrder: "asc" },
          include: { related: { include: cardInclude } },
        },
      },
    });
    if (!p || p.status !== "ACTIVE") return null;
    const attributes = p.attributes as Attributes;
    const card = toCard(p);
    const activeRelated = p.related.filter((r) => r.related.status === "ACTIVE");
    const relatedOf = (kind: string) => activeRelated.filter((r) => r.kind === kind).map((r) => toCard(r.related));
    const upgrade = relatedOf("UPGRADE")[0] ?? null;
    return {
      ...card,
      description: p.description,
      tags: p.tags,
      attributeSet: p.primaryCategory.attributeSet,
      attributes,
      specs: specRows(p.primaryCategory.attributeSet, attributes),
      images: p.images.map(toImage),
      variants: p.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        title: v.title,
        options: v.options as Record<string, string>,
        priceMinor: v.priceMinor ?? p.priceMinor,
        stock: stockInfo(v.inventory.reduce((s, i) => s + i.quantity, 0)),
      })),
      categoryPath: [
        ...(p.primaryCategory.parent ? [p.primaryCategory.parent] : []),
        { slug: p.primaryCategory.slug, name: p.primaryCategory.name },
      ],
      location: p.locations[0] ? { zone: p.locations[0].zone, verified: p.locations[0].verified } : null,
      // The upgrade gets its own section, so it is not repeated among similar products.
      similar: relatedOf("SIMILAR").filter((r) => r.id !== upgrade?.id),
      complementary: relatedOf("COMPLEMENTARY"),
      upgrade,
      updatedAt: p.updatedAt.toISOString(),
    };
  },

  async listCollections(kind) {
    const rows = await prisma.collection.findMany({
      where: kind ? { kind } : undefined,
      orderBy: { sortOrder: "asc" },
      include: { _count: { select: { products: { where: { product: { status: "ACTIVE" } } } } } },
    });
    return rows.map((c) => ({
      slug: c.slug,
      kind: c.kind,
      title: c.title,
      description: c.description,
      image: c.imageUrl ? { url: c.imageUrl, alt: c.imageAlt ?? c.title, width: null, height: null, credit: credit(c.imageCredit) } : null,
      productCount: c._count.products,
    }));
  },

  async getCollection(slug) {
    const c = await prisma.collection.findUnique({ where: { slug }, include: { _count: { select: { products: { where: { product: { status: "ACTIVE" } } } } } } });
    if (!c) return null;
    return {
      slug: c.slug,
      kind: c.kind,
      title: c.title,
      description: c.description,
      image: c.imageUrl ? { url: c.imageUrl, alt: c.imageAlt ?? c.title, width: null, height: null, credit: credit(c.imageCredit) } : null,
      productCount: c._count.products,
    };
  },

  async getStore() {
    const s = await prisma.store.findFirst();
    return s ? { name: s.name, address: s.address, city: s.city, phones: s.phones, verified: s.verified } : null;
  },

  async listProductsByIds(ids) {
    if (!ids.length) return [];
    const rows = await prisma.product.findMany({ where: { id: { in: ids }, status: "ACTIVE" }, include: cardInclude });
    const byId = new Map(rows.map((r) => [r.id, toCard(r)]));
    return ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
  },

  async getCartLines(variantIds) {
    if (!variantIds.length) return [];
    const rows = await prisma.variant.findMany({
      where: { id: { in: variantIds }, product: { status: "ACTIVE" } },
      include: { inventory: true, product: { include: cardInclude } },
    });
    return rows.map((v) => ({
      variantId: v.id,
      variantTitle: v.title,
      sku: v.sku,
      unitPriceMinor: v.priceMinor ?? v.product.priceMinor,
      stock: stockInfo(v.inventory.reduce((s, i) => s + i.quantity, 0)),
      product: toCard(v.product),
    }));
  },

  async findBySku(sku) {
    const normalized = sku.trim().toUpperCase();
    const product = await prisma.product.findFirst({
      where: { status: "ACTIVE", OR: [{ sku: normalized }, { variants: { some: { sku: normalized } } }] },
      select: { slug: true },
    });
    return product;
  },

  async listImageCredits() {
    const rows = await prisma.productImage.findMany({
      select: { provenance: true, product: { select: { title: true, slug: true } } },
      orderBy: { product: { sku: "asc" } },
    });
    return rows.map((r) => ({ title: r.product.title, slug: r.product.slug, credit: credit(r.provenance) }));
  },

  async listSearchDocuments() {
    const rows = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      include: {
        ...cardInclude,
        categories: { select: { category: { select: { slug: true, name: true, parent: { select: { slug: true, name: true } } } } } },
      },
    });
    return rows.map((p) => {
      const linked = p.categories.flatMap(({ category: c }) => [{ slug: c.slug, name: c.name }, ...(c.parent ? [c.parent] : [])]);
      return {
        card: toCard(p),
        attributes: p.attributes as Attributes,
        attributeSet: p.primaryCategory.attributeSet,
        tags: p.tags,
        categories: [...new Map(linked.map((c) => [c.slug, c])).values()],
        skus: [p.sku, ...p.variants.map((v) => v.sku)],
        variantOptions: p.variants.flatMap((v) => Object.values((v.options ?? {}) as Record<string, string>)),
      };
    });
  },

  async listProductSlugs() {
    const rows = await prisma.product.findMany({ where: { status: "ACTIVE" }, select: { slug: true } });
    return rows.map((r) => r.slug);
  },
};
