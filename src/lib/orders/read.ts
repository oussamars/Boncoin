import "server-only";
import { prisma } from "@/lib/db";

export async function getDemoOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    select: {
      id: true,
      reference: true,
      fulfillment: true,
      customerName: true,
      customerPhone: true,
      customerEmail: true,
      city: true,
      addressLine: true,
      subtotalMinor: true,
      totalMinor: true,
      createdAt: true,
      items: { select: { id: true, title: true, sku: true, unitPriceMinor: true, quantity: true, lineTotalMinor: true, product: { select: { slug: true, status: true } } } },
    },
  });
}
