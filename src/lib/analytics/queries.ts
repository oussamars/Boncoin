import "server-only";
import { io } from "next/cache";
import { prisma } from "@/lib/db";
import { summarize, topProducts, type CountRow, type ProductRow } from "./summary";

/** Everything the dashboard shows, for the last `periodMs` (null: all). Real rows only: nothing is estimated. */
export async function getAnalytics(periodMs: number | null) {
  await io(); // request time, not build time
  const from = new Date(periodMs === null ? 0 : Date.now() - periodMs);
  const [counts, products, labels, orders, first] = await Promise.all([
    prisma.$queryRaw<CountRow[]>`
      SELECT type::text AS type, mode::text AS mode, COUNT(*)::int AS events, COUNT(DISTINCT "sessionId")::int AS sessions
      FROM "Event" WHERE "createdAt" >= ${from}
      GROUP BY GROUPING SETS ((type, mode), (type), ())`,
    prisma.$queryRaw<ProductRow[]>`
      SELECT e."productId" AS "productId", p.title, p.sku, e.type::text AS type, COUNT(*)::int AS events
      FROM "Event" e JOIN "Product" p ON p.id = e."productId"
      WHERE e."createdAt" >= ${from} AND e.type IN ('PRODUCT_VIEW', 'QR_SCAN', 'COMPARE', 'ADD_TO_CART')
      GROUP BY e."productId", p.title, p.sku, e.type`,
    prisma.$queryRaw<{ code: string; title: string; scans: number; sessions: number; active: boolean }[]>`
      SELECT q.code, p.title, q.active, COUNT(*)::int AS scans, COUNT(DISTINCT e."sessionId")::int AS sessions
      FROM "Event" e JOIN "QRCode" q ON q.id = e."qrId" JOIN "Product" p ON p.id = q."productId"
      WHERE e.type = 'QR_SCAN' AND e."createdAt" >= ${from}
      GROUP BY q.code, p.title, q.active ORDER BY scans DESC, q.code LIMIT 10`,
    prisma.order.aggregate({ where: { createdAt: { gte: from } }, _count: true, _sum: { totalMinor: true } }),
    prisma.event.findFirst({ orderBy: { createdAt: "asc" }, select: { createdAt: true } }),
  ]);
  return {
    ...summarize(counts),
    products: topProducts(products),
    labels,
    orders: { count: orders._count, totalMinor: orders._sum.totalMinor ?? 0 },
    firstEventAt: first?.createdAt ?? null,
  };
}

/** Admin "reset counters" before a presentation: deletes recorded events only (orders and labels stay). */
export async function deleteAllEvents() {
  return (await prisma.event.deleteMany()).count;
}
