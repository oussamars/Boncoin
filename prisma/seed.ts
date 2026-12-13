/**
 * Seeds the SYNTHETIC demo catalog. Destructive: wipes catalog, QR, events and demo orders first.
 * Run with `npm run db:seed`.
 */
import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Prisma } from "../src/generated/prisma/client";
import { attributesSchema, ATTRIBUTE_SETS } from "../src/lib/catalog/attributes";
import { demoIds } from "../src/lib/ids";
import { demoQrCode, RETIRED_DEMO_LABEL } from "../src/lib/qr/demo-codes";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/admin/password";
import { categories } from "./seed-data/categories";
import { collections } from "./seed-data/collections";
import { products, type SeedProduct } from "./seed-data/products";
import { demoZones, store } from "./seed-data/store";

interface SeedImage {
  url: string;
  alt?: string;
  width?: number;
  height?: number;
  kind?: "PRODUCT" | "LIFESTYLE";
  provenance: Record<string, string>;
}
interface ImageMap {
  products: Record<string, SeedImage[]>;
  categories: Record<string, SeedImage>;
  collections: Record<string, SeedImage>;
}

const images: ImageMap = JSON.parse(readFileSync(join(__dirname, "seed-data/images.json"), "utf8"));
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
const DH = (amount: number) => Math.round(amount * 100);
const NEW_UNTIL = new Date(Date.now() + 1000 * 60 * 60 * 24 * 60); // 60 days

function validate() {
  const problems: string[] = [];
  const slugs = new Set<string>();
  const skus = new Set<string>();
  const subcats = new Map(categories.flatMap((c) => c.children.map((s) => [s.slug, s.attributeSet] as const)));
  const allCats = new Set([...categories.map((c) => c.slug), ...subcats.keys()]);
  for (const p of products) {
    if (slugs.has(p.slug)) throw new Error(`Duplicate slug ${p.slug}`);
    if (skus.has(p.sku)) throw new Error(`Duplicate SKU ${p.sku}`);
    slugs.add(p.slug);
    skus.add(p.sku);
    if (!subcats.has(p.category)) throw new Error(`${p.slug}: unknown category ${p.category}`);
    for (const c of p.also ?? []) if (!allCats.has(c)) throw new Error(`${p.slug}: unknown category ${c}`);
    const parsed = attributesSchema.safeParse(p.attributes);
    if (!parsed.success) throw new Error(`${p.slug}: ${parsed.error.issues.map((i) => i.message).join(", ")}`);
    const set = ATTRIBUTE_SETS[subcats.get(p.category)!];
    for (const key of Object.keys(p.attributes)) {
      if (!(set.keys as readonly string[]).includes(key)) {
        problems.push(`${p.slug}: attribute ${key} is not in set for ${p.category}`);
      }
    }
    if (p.compareAt !== undefined && p.compareAt <= p.price) throw new Error(`${p.slug}: compareAt must exceed price`);
  }
  for (const p of products) {
    for (const c of p.complements ?? []) if (!slugs.has(c)) throw new Error(`${p.slug}: unknown complement ${c}`);
  }
  if (problems.length) throw new Error(`Invalid seed data:\n${problems.join("\n")}`);
}

async function wipe() {
  await prisma.assistanceRequest.deleteMany();
  await prisma.event.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.qRCode.deleteMany();
  await prisma.collectionProduct.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.relatedProduct.deleteMany();
  await prisma.productLocation.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.variant.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productCategory.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany({ where: { parentId: { not: null } } });
  await prisma.category.deleteMany();
  await prisma.store.deleteMany();
  await prisma.adminUser.deleteMany();
}

/** Demo admin from .env (ADMIN_EMAIL, ADMIN_PASSWORD). No password set → no admin account, never a default one. */
async function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || "admin@demo.local").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD ?? "";
  if (password.length < MIN_PASSWORD_LENGTH) {
    console.warn(`No admin account: set ADMIN_PASSWORD (${MIN_PASSWORD_LENGTH}+ characters) in .env, then reseed.`);
    return null;
  }
  await prisma.adminUser.create({ data: { id: "adm_demo", email, name: "Admin démo", passwordHash: await hashPassword(password) } });
  return email;
}

function imageCreate(list: SeedImage[] | undefined, title: string): Prisma.ProductImageCreateWithoutProductInput[] {
  return (list ?? []).map((img, i) => ({
    url: img.url,
    alt: img.alt ?? `${title}, photo d'illustration`,
    width: img.width,
    height: img.height,
    kind: img.kind ?? (i === 0 ? "PRODUCT" : "LIFESTYLE"),
    sortOrder: i,
    provenance: img.provenance,
  }));
}

async function main() {
  validate();
  await wipe();

  const shop = await prisma.store.create({ data: { id: demoIds.store("tassila"), ...store } });

  // Categories
  const catId = new Map<string, string>();
  const topOf = new Map<string, string>();
  for (const [i, top] of categories.entries()) {
    const img = images.categories[top.slug];
    const created = await prisma.category.create({
      data: {
        id: demoIds.category(top.slug),
        slug: top.slug,
        name: top.name,
        description: top.description,
        sortOrder: i,
        isPro: top.isPro ?? false,
        imageUrl: img?.url,
        imageAlt: img?.alt,
        imageCredit: img?.provenance,
      },
    });
    catId.set(top.slug, created.id);
    for (const [j, sub] of top.children.entries()) {
      const subImg = images.categories[sub.slug];
      const child = await prisma.category.create({
        data: {
          id: demoIds.category(sub.slug),
          slug: sub.slug,
          name: sub.name,
          attributeSet: sub.attributeSet,
          sortOrder: j,
          parentId: created.id,
          isPro: top.isPro ?? false,
          imageUrl: subImg?.url,
          imageAlt: subImg?.alt,
          imageCredit: subImg?.provenance,
        },
      });
      catId.set(sub.slug, child.id);
      topOf.set(sub.slug, top.slug);
    }
  }

  // Products
  const productId = new Map<string, string>();
  for (const p of products) {
    const variants = p.variants ?? [{ title: "Standard", options: {}, stock: p.stock ?? 0 }];
    const categoryIds = [...new Set([p.category, ...(p.also ?? [])])].map((slug) => catId.get(slug)!);
    const created = await prisma.product.create({
      data: {
        id: demoIds.product(p.sku),
        slug: p.slug,
        sku: p.sku,
        brand: p.brand,
        title: p.title,
        subtitle: p.subtitle,
        description: p.description,
        priceMinor: DH(p.price),
        compareAtMinor: p.compareAt ? DH(p.compareAt) : null,
        attributes: p.attributes as Prisma.InputJsonValue,
        tags: p.tags ?? [],
        isPro: p.isPro ?? false,
        source: "DEMO",
        isDemo: true,
        newUntil: p.isNew ? NEW_UNTIL : null,
        primaryCategoryId: catId.get(p.category)!,
        categories: { create: categoryIds.map((categoryId) => ({ categoryId })) },
        images: { create: imageCreate(images.products[p.slug], p.title) },
        locations: {
          create: { storeId: shop.id, zone: demoZones[topOf.get(p.category)!], verified: false },
        },
        variants: {
          create: variants.map((v, i) => {
            const suffix = variants.length === 1 ? "STD" : String(i + 1).padStart(2, "0");
            return {
              id: demoIds.variant(p.sku, suffix),
              sku: `${p.sku}-${suffix}`,
              title: v.title,
              options: v.options,
              priceMinor: v.price ? DH(v.price) : null,
              sortOrder: i,
              inventory: { create: { storeId: shop.id, quantity: v.stock } },
            };
          }),
        },
      },
    });
    productId.set(p.slug, created.id);
  }

  // QR labels: one per product, plus a retired label that shows the "désactivée" fallback.
  const labels: Prisma.QRCodeCreateManyInput[] = products.map((p) => {
    const code = demoQrCode(p.sku);
    return { id: demoIds.qr(code), code, productId: productId.get(p.slug)!, storeId: shop.id, label: `Étiquette ${p.sku}` };
  });
  const retired = products.find((p) => p.sku === RETIRED_DEMO_LABEL.sku)!;
  const retiredCode = demoQrCode(retired.sku, RETIRED_DEMO_LABEL.label);
  labels.push({ id: demoIds.qr(retiredCode), code: retiredCode, productId: productId.get(retired.slug)!, storeId: shop.id, label: `Ancienne étiquette ${retired.sku} (démo)`, active: false });
  if (new Set(labels.map((l) => l.code)).size !== labels.length) throw new Error("Duplicate demo QR code");
  await prisma.qRCode.createMany({ data: labels });

  // Relations: complementary (curated), similar and upgrade (same subcategory, by price proximity).
  const relations: Prisma.RelatedProductCreateManyInput[] = [];
  const bySub = new Map<string, SeedProduct[]>();
  for (const p of products) bySub.set(p.category, [...(bySub.get(p.category) ?? []), p]);
  for (const p of products) {
    const id = productId.get(p.slug)!;
    (p.complements ?? []).forEach((slug, i) =>
      relations.push({ productId: id, relatedId: productId.get(slug)!, kind: "COMPLEMENTARY", sortOrder: i }),
    );
    const peers = (bySub.get(p.category) ?? []).filter((o) => o.slug !== p.slug);
    peers
      .toSorted((a, b) => Math.abs(a.price - p.price) - Math.abs(b.price - p.price))
      .slice(0, 4)
      .forEach((o, i) => relations.push({ productId: id, relatedId: productId.get(o.slug)!, kind: "SIMILAR", sortOrder: i }));
    const upgrade = peers.filter((o) => o.price > p.price).toSorted((a, b) => a.price - b.price)[0];
    if (upgrade) relations.push({ productId: id, relatedId: productId.get(upgrade.slug)!, kind: "UPGRADE" });
  }
  await prisma.relatedProduct.createMany({ data: relations, skipDuplicates: true });

  // Collections (rooms and projects)
  for (const [i, c] of collections.entries()) {
    const img = images.collections[c.slug];
    const members = products.filter((p) => (c.kind === "ROOM" ? p.rooms : p.projects)?.includes(c.slug as never));
    await prisma.collection.create({
      data: {
        id: demoIds.collection(c.slug),
        slug: c.slug,
        kind: c.kind,
        title: c.title,
        description: c.description,
        sortOrder: i,
        imageUrl: img?.url,
        imageAlt: img?.alt,
        imageCredit: img?.provenance,
        products: { create: members.map((p, j) => ({ productId: productId.get(p.slug)!, sortOrder: j })) },
      },
    });
  }

  const admin = await seedAdmin();

  const withImages = products.filter((p) => images.products[p.slug]?.length).length;
  const diySubs = new Set(categories.find((c) => c.slug === "bricolage")!.children.map((c) => c.slug));
  const pro = products.filter((p) => diySubs.has(p.category)).length;
  console.log(
    `Seeded ${products.length} demo products (${pro} bricolage = ${Math.round((pro / products.length) * 100)} %), ` +
      `${catId.size} categories, ${collections.length} collections, ${relations.length} relations, ${labels.length} QR labels, ` +
      `${withImages}/${products.length} products with photos. Admin: ${admin ?? "none"}.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
