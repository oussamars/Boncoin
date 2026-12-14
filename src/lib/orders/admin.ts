import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export const ORDERS_PAGE_SIZE = 20;

const select = {
  id: true,
  reference: true,
  status: true,
  fulfillment: true,
  customerName: true,
  customerPhone: true,
  customerEmail: true,
  city: true,
  addressLine: true,
  subtotalMinor: true,
  totalMinor: true,
  createdAt: true,
  items: { select: { id: true, title: true, sku: true, unitPriceMinor: true, quantity: true, lineTotalMinor: true, product: { select: { slug: true } } } },
} satisfies Prisma.OrderSelect;

/**
 * Admin list of demo orders, newest first. `q` matches the reference, the customer name or the phone digits.
 * Contact details are only shown to a signed-in admin.
 */
export async function listDemoOrders({ q, page }: { q: string; page: number }) {
  const query = q.trim();
  // Phones are stored as "06…": an international prefix (+212, 00212) is read as the leading 0.
  const digits = query.replace(/\D/g, "").replace(/^(?:00)?212/, "0");
  const where: Prisma.OrderWhereInput = query
    ? {
        OR: [
          { reference: { contains: query, mode: "insensitive" } },
          { customerName: { contains: query, mode: "insensitive" } },
          ...(digits.length >= 4 ? [{ customerPhone: { contains: digits } }] : []),
        ],
      }
    : {};
  const total = await prisma.order.count({ where });
  const pages = Math.max(1, Math.ceil(total / ORDERS_PAGE_SIZE));
  // A stale link or a narrower search never lands on an empty page past the end.
  const current = Math.min(Math.max(1, page), pages);
  const orders = await prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (current - 1) * ORDERS_PAGE_SIZE, take: ORDERS_PAGE_SIZE, select });
  return { total, orders, pages, page: current };
}
