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
