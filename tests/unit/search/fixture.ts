/** Search documents built from the seed data (same products the demo DB holds), no database needed. */
import { categories } from "../../../prisma/seed-data/categories";
import { products } from "../../../prisma/seed-data/products";
import { summarize } from "@/lib/catalog/attributes";
import { buildIndex } from "@/lib/search/engine";
import type { SearchDocument } from "@/lib/search/types";
import type { ProductCardData } from "@/lib/catalog/types";

const sub = new Map(categories.flatMap((top) => top.children.map((c) => [c.slug, { ...c, parent: top }] as const)));
const anyCategory = (slug: string): { slug: string; name: string }[] => {
  const s = sub.get(slug);
  if (s) return [{ slug: s.slug, name: s.name }, { slug: s.parent.slug, name: s.parent.name }];
  const top = categories.find((c) => c.slug === slug);
  if (!top) throw new Error(`unknown category ${slug}`);
  return [{ slug: top.slug, name: top.name }];
};

export const documents: SearchDocument[] = products.map((p) => {
  const primary = sub.get(p.category)!;
  const variants = p.variants ?? [{ title: "Standard", options: {}, stock: p.stock ?? 0 }];
  const prices = variants.map((v) => (v.price ?? p.price) * 100);
  const quantity = variants.reduce((n, v) => n + v.stock, 0);
  const card: ProductCardData = {
    id: p.sku,
    slug: p.slug,
    sku: p.sku,
    title: p.title,
    subtitle: p.subtitle,
    brand: p.brand ?? null,
    priceMinor: Math.min(...prices),
    maxPriceMinor: Math.max(...prices),
    basePriceMinor: p.price * 100,
    compareAtMinor: p.compareAt ? p.compareAt * 100 : null,
    image: null,
    summary: summarize(primary.attributeSet, p.attributes),
    stock: { status: quantity === 0 ? "out" : quantity <= 3 ? "low" : "in", quantity },
    isNew: !!p.isNew,
    isDemo: true,
    category: { slug: primary.slug, name: primary.name },
    variantCount: variants.length,
  };
  return {
    card,
    attributes: p.attributes,
    attributeSet: primary.attributeSet,
    tags: p.tags ?? [],
    categories: [...new Map([p.category, ...(p.also ?? [])].flatMap(anyCategory).map((c) => [c.slug, c] as const)).values()],
    variantOptions: variants.flatMap((v) => Object.values(v.options)),
    skus: [p.sku, ...variants.map((_, i) => `${p.sku}-${variants.length === 1 ? "STD" : String(i + 1).padStart(2, "0")}`)],
  };
});

export const index = buildIndex(documents);
