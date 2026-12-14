/**
 * Direct database reads for what the UI cannot show yet (recorded events, renamed slugs). Plain SQL through `pg`:
 * the generated Prisma client is ESM-only, which Playwright's test loader cannot import.
 */
import "dotenv/config";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 2 });

export type EventRow = Record<string, unknown> & { mode: string; productId: string | null; sessionId: string | null; meta: unknown };

export async function scansFor(code: string): Promise<EventRow[]> {
  const { rows } = await pool.query(
    `SELECT e.* FROM "Event" e JOIN "QRCode" q ON q.id = e."qrId" WHERE e.type = 'QR_SCAN' AND q.code = $1 ORDER BY e."createdAt" DESC`,
    [code],
  );
  return rows;
}

export async function productSlug(sku: string): Promise<string> {
  const { rows } = await pool.query(`SELECT slug FROM "Product" WHERE sku = $1`, [sku]);
  return rows[0].slug;
}

export async function setProductStatus(sku: string, status: "ACTIVE" | "ARCHIVED") {
  await pool.query(`UPDATE "Product" SET status = $2::"ProductStatus" WHERE sku = $1`, [sku, status]);
}

export async function setProductSlug(sku: string, slug: string) {
  await pool.query(`UPDATE "Product" SET slug = $2 WHERE sku = $1`, [sku, slug]);
}

export async function productPrice(sku: string): Promise<number> {
  const { rows } = await pool.query(`SELECT "priceMinor" FROM "Product" WHERE sku = $1`, [sku]);
  return rows[0].priceMinor;
}

export async function deleteLabel(code: string) {
  await pool.query(`DELETE FROM "QRCode" WHERE code = $1`, [code]);
}

export async function stockOf(variantId: string): Promise<number> {
  const { rows } = await pool.query(`SELECT COALESCE(SUM(quantity), 0)::int AS q FROM "Inventory" WHERE "variantId" = $1`, [variantId]);
  return rows[0].q;
}

export async function setStock(variantId: string, quantity: number) {
  await pool.query(`UPDATE "Inventory" SET quantity = $2 WHERE "variantId" = $1`, [variantId, quantity]);
}

export async function setProductPrice(sku: string, priceMinor: number) {
  await pool.query(`UPDATE "Product" SET "priceMinor" = $2 WHERE sku = $1`, [sku, priceMinor]);
}

/** Orders containing a variant (tests run in parallel: count only what the test itself could create). */
export async function ordersWith(variantId: string): Promise<number> {
  const { rows } = await pool.query(`SELECT COUNT(DISTINCT "orderId")::int AS n FROM "OrderItem" WHERE "variantId" = $1`, [variantId]);
  return rows[0].n;
}

export async function orderByReference(reference: string) {
  const { rows } = await pool.query(`SELECT o.*, (SELECT json_agg(i) FROM "OrderItem" i WHERE i."orderId" = o.id) AS items FROM "Order" o WHERE reference = $1`, [reference]);
  return rows[0] as { id: string; fulfillment: string; customerPhone: string; city: string | null; totalMinor: number; items: { sku: string; quantity: number; unitPriceMinor: number }[] } | undefined;
}

export async function deleteOrder(reference: string) {
  await pool.query(`DELETE FROM "Order" WHERE reference = $1`, [reference]);
}

/** Removes the orders a test created for a variant (the newest ones, beyond `keep`). */
export async function deleteOrdersWith(variantId: string, keep: number) {
  await pool.query(
    `DELETE FROM "Order" WHERE id IN (SELECT o.id FROM "Order" o JOIN "OrderItem" i ON i."orderId" = o.id WHERE i."variantId" = $1 ORDER BY o."createdAt" DESC LIMIT GREATEST((SELECT COUNT(DISTINCT "orderId") FROM "OrderItem" WHERE "variantId" = $1) - $2, 0))`,
    [variantId, keep],
  );
}

export async function eventsForSession(sessionId: string): Promise<EventRow[]> {
  const { rows } = await pool.query(`SELECT * FROM "Event" WHERE "sessionId" = $1 ORDER BY "createdAt"`, [sessionId]);
  return rows;
}

export async function eventColumns(): Promise<string[]> {
  const { rows } = await pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'Event' ORDER BY column_name`);
  return rows.map((r) => r.column_name);
}

/** Ids of products on sale among `ids` (answers must only show real, on-sale products). */
export async function activeProductIds(ids: string[]): Promise<string[]> {
  const { rows } = await pool.query(`SELECT id FROM "Product" WHERE id = ANY($1) AND status = 'ACTIVE'`, [ids]);
  return rows.map((r) => r.id);
}

/** "Demander un vendeur" requests of one anonymous session. */
export async function assistanceFor(sessionId: string): Promise<{ id: string; productId: string; status: string }[]> {
  const { rows } = await pool.query(`SELECT id, "productId", status FROM "AssistanceRequest" WHERE "sessionId" = $1 ORDER BY "createdAt"`, [sessionId]);
  return rows;
}

export async function assistanceEventsFor(sessionId: string): Promise<number> {
  const { rows } = await pool.query(`SELECT count(*)::int AS n FROM "Event" WHERE type = 'ASSISTANCE_REQUEST' AND "sessionId" = $1`, [sessionId]);
  return rows[0].n;
}

/** A demo order written directly (admin list tests); returns its id for cleanup. */
export async function insertDemoOrder(o: { reference: string; name: string; phone: string; fulfillment: "PICKUP" | "DELIVERY"; city?: string; address?: string }) {
  const id = `ord_test_${o.reference.toLowerCase().replace(/[^a-z0-9]/g, "")}`;
  await pool.query(
    `INSERT INTO "Order" (id, reference, status, fulfillment, "customerName", "customerPhone", city, "addressLine", "subtotalMinor", "totalMinor", currency, "isDemo", "createdAt")
     VALUES ($1, $2, 'DEMO_CONFIRMED', $3, $4, $5, $6, $7, 1298000, 1298000, 'MAD', true, now())`,
    [id, o.reference, o.fulfillment, o.name, o.phone, o.city ?? null, o.address ?? null],
  );
  await pool.query(
    `INSERT INTO "OrderItem" (id, "orderId", "productId", title, sku, "unitPriceMinor", quantity, "lineTotalMinor")
     VALUES ($1, $2, 'p_bc0034', 'Réfrigérateur 2 portes 450 L No Frost', 'BC-0034', 649000, 2, 1298000)`,
    [`${id}_1`, id],
  );
  return id;
}
