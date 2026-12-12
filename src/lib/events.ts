import "server-only";
import type { EventType, ShoppingMode } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

export interface EventInput {
  type: EventType;
  mode: ShoppingMode;
  productId?: string;
  qrId?: string;
  /** Anonymous random id from a short-lived cookie: no IP, user agent or fingerprint is ever stored. */
  sessionId?: string;
  meta?: Record<string, string>;
}

/** Records an event; a failure is logged and never blocks the customer's action. */
export async function recordEvent(e: EventInput) {
  try {
    await prisma.event.create({ data: e });
  } catch (err) {
    console.error("[events] not recorded:", e.type, err instanceof Error ? err.message : err);
  }
}

/** Window during which the same device, product and action count once (views, comparisons, add-to-cart). */
export const DEDUPE_MS = 30 * 60 * 1000;

/**
 * Records an event unless the same session already did the same thing to the same product within DEDUPE_MS.
 * Best effort: two requests in the same instant may both be counted.
 */
export async function recordOnce(e: EventInput & { productId: string; sessionId: string }, now: number) {
  try {
    const seen = await prisma.event.findFirst({
      where: { type: e.type, productId: e.productId, sessionId: e.sessionId, createdAt: { gte: new Date(now - DEDUPE_MS) } },
      select: { id: true },
    });
    if (!seen) await prisma.event.create({ data: e });
  } catch (err) {
    console.error("[events] not recorded:", e.type, err instanceof Error ? err.message : err);
  }
}
