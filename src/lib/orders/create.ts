import "server-only";
import { randomInt } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { QR_ALPHABET } from "@/lib/qr/code";
import type { CheckoutForm } from "./form";

export type OrderProblem =
  | { kind: "changed" } // a price changed or a product left the catalogue since the summary was shown
  | { kind: "stock"; title: string; available: number };

export type PlaceOrderResult = { ok: true; id: string; reference: string } | { ok: false; problem: OrderProblem };

class Refused extends Error {
  constructor(readonly problem: OrderProblem) {
    super(problem.kind);
  }
}

/** "DEMO-K7M2QX": readable over the phone (Crockford alphabet: no O, I or L to confuse with 0 and 1). */
function newReference() {
  return `DEMO-${Array.from({ length: 6 }, () => QR_ALPHABET[randomInt(QR_ALPHABET.length)]).join("")}`;
}

/**
 * Creates a demo order in one transaction. Prices and stock are read here, never taken from the client;
 * `expectedSubtotalMinor` is what the customer saw, so a change in between is refused instead of charged.
 * Stock rows are locked while they are checked and decremented, so two orders cannot both take the last unit.
 */
export async function placeDemoOrder(form: CheckoutForm, lines: { variantId: string; quantity: number }[], expectedSubtotalMinor: number): Promise<PlaceOrderResult> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction(async (tx) => {
        const variants = await tx.variant.findMany({
          where: { id: { in: lines.map((l) => l.variantId) }, product: { status: "ACTIVE" } },
          select: { id: true, sku: true, title: true, priceMinor: true, product: { select: { id: true, sku: true, title: true, priceMinor: true } } },
        });
        const byId = new Map(variants.map((v) => [v.id, v]));
        if (byId.size !== lines.length) throw new Refused({ kind: "changed" });
        const items = lines.map((l) => {
          const v = byId.get(l.variantId)!;
          const unit = v.priceMinor ?? v.product.priceMinor;
          return {
            productId: v.product.id,
            variantId: v.id,
            title: v.title === "Standard" ? v.product.title : `${v.product.title} · ${v.title}`,
            sku: v.title === "Standard" ? v.product.sku : v.sku, // the reference shown to the customer
            unitPriceMinor: unit,
            quantity: l.quantity,
            lineTotalMinor: unit * l.quantity,
          };
        });
        const subtotal = items.reduce((s, i) => s + i.lineTotalMinor, 0);
        if (subtotal !== expectedSubtotalMinor) throw new Refused({ kind: "changed" });

        // Same stock as the quote (all stores): rows are locked, so a parallel order waits and then sees what is left.
        for (const item of items) {
          const rows = await tx.$queryRaw<{ storeId: string; quantity: number }[]>`
            SELECT "storeId", quantity FROM "Inventory" WHERE "variantId" = ${item.variantId} ORDER BY "storeId" FOR UPDATE`;
          const available = rows.reduce((s, r) => s + Math.max(r.quantity, 0), 0);
          if (available < item.quantity) throw new Refused({ kind: "stock", title: item.title, available });
          let rest = item.quantity;
          for (const r of rows) {
            const take = Math.min(rest, Math.max(r.quantity, 0));
            if (take > 0) await tx.inventory.update({ where: { variantId_storeId: { variantId: item.variantId, storeId: r.storeId } }, data: { quantity: { decrement: take } } });
            rest -= take;
          }
        }

        const order = await tx.order.create({
          data: {
            reference: newReference(),
            fulfillment: form.fulfillment,
            customerName: form.name,
            customerPhone: form.phone,
            customerEmail: form.email || null,
            city: form.fulfillment === "DELIVERY" ? form.city : null,
            addressLine: form.fulfillment === "DELIVERY" ? form.address : null,
            subtotalMinor: subtotal,
            // Delivery fees are not known (no policy published): the total is the items, fees to be confirmed.
            totalMinor: subtotal,
            items: { create: items },
          },
          select: { id: true, reference: true },
        });
        return { ok: true as const, ...order };
      });
    } catch (err) {
      if (err instanceof Refused) return { ok: false, problem: err.problem };
      // Reference already taken (1 in a billion per order): draw another one.
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002" && attempt < 2) continue;
      throw err;
    }
  }
  throw new Error("unreachable");
}
