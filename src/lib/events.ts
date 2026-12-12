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
