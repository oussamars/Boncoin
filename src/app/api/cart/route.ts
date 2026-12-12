import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";
import { idSchema } from "@/lib/ids";
import { MAX_CART_LINES, MAX_QTY } from "@/lib/limits";
import { limitRequest, tooManyRequests } from "@/lib/rate-limit";

const bodySchema = z.object({
  lines: z
    .array(z.object({ variantId: idSchema, quantity: z.number().int().min(1).max(MAX_QTY) }))
    .max(MAX_CART_LINES),
});

/**
 * POST /api/cart: prices a cart from the database. The client only sends variant ids and quantities;
 * prices, availability and totals are computed here (never trusted from the client).
 */
export async function POST(request: Request) {
  const rate = limitRequest("cartQuote", request.headers);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSeconds);
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return Response.json({ error: "Requête invalide" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Panier invalide" }, { status: 400 });

  const data = await prismaCatalog.getCartLines(parsed.data.lines.map((l) => l.variantId));
  const byId = new Map(data.map((d) => [d.variantId, d]));
  const lines = parsed.data.lines.flatMap((l) => {
    const d = byId.get(l.variantId);
    if (!d) return [];
    const available = d.stock.quantity;
    const quantity = Math.min(l.quantity, Math.max(available, 0));
    return [{ ...d, requestedQuantity: l.quantity, quantity, lineTotalMinor: d.unitPriceMinor * quantity, issue: available === 0 ? "out" : quantity < l.quantity ? "reduced" : null }];
  });
  const removed = parsed.data.lines.filter((l) => !byId.has(l.variantId)).map((l) => l.variantId);
  const subtotalMinor = lines.reduce((sum, l) => sum + l.lineTotalMinor, 0);
  return Response.json({ lines, removed, subtotalMinor, currency: "MAD" }, { headers: { "Cache-Control": "no-store" } });
}
