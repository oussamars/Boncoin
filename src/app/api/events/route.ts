import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { recordOnce } from "@/lib/events";
import { idSchema } from "@/lib/ids";
import { MAX_COMPARE } from "@/lib/limits";
import { UUID } from "@/lib/qr/open-label";
import { limitRequest, tooManyRequests } from "@/lib/rate-limit";
import { eventMode, SESSION_COOKIE, sessionCookie, STORE_COOKIE } from "@/lib/store-mode";

/** What pages may report: nothing typed by the visitor, no contact data. Scans and orders are recorded by the server itself. */
const TRACKED = ["PRODUCT_VIEW", "COMPARE", "ADD_TO_CART"] as const;

const bodySchema = z.object({
  type: z.enum(TRACKED),
  productIds: z.array(idSchema).min(1).max(MAX_COMPARE),
});

/**
 * POST /api/events: anonymous measurement. The session is a random id in an httpOnly cookie that ends after 30 minutes
 * without activity; no IP address, user agent or fingerprint is stored. Answers 204 whether or not the event is kept.
 */
export async function POST(request: NextRequest) {
  // Only this site's pages: JSON forces a CORS preflight on other origins, and browsers flag cross-site requests.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "JSON attendu" }, { status: 415 });
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NextResponse.json({ error: "Origine refusée" }, { status: 403 });
  const rate = limitRequest("events", request.headers);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSeconds);
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Événement invalide" }, { status: 400 });

  const previous = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionId = previous && UUID.test(previous) ? previous : randomUUID();
  const mode = await eventMode(request.cookies.get(STORE_COOKIE)?.value);
  // Only products on sale: ids are client-supplied.
  const products = await prisma.product.findMany({ where: { id: { in: [...new Set(parsed.data.productIds)] }, status: "ACTIVE" }, select: { id: true } });
  const now = Date.now();
  for (const { id } of products) await recordOnce({ type: parsed.data.type, mode, productId: id, sessionId }, now);

  const res = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, sessionId, sessionCookie);
  return res;
}
