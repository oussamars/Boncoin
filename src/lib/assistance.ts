import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

/** A device asking again for the same product within this window gets "already in the queue", not a duplicate. */
export const ASSISTANCE_DEDUPE_MS = 10 * 60 * 1000;

/** Time in the shop's time zone ("14:32"), for the confirmation and the admin queue. */
export function shopTime(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" }).format(date);
}

export type AssistanceOutcome = { status: "created" | "already"; at: Date } | { status: "unavailable" };

/**
 * Adds a demo-only "demander un vendeur" request (store mode). Nobody is notified: the request is only shown in
 * the admin queue. One open request per device and product within ASSISTANCE_DEDUPE_MS; the analytics event
 * is written in the same transaction, so the statistics never count a request that was not queued.
 */
export async function requestAssistance(input: { productId: string; storeSlug: string; sessionId: string; now: number }): Promise<AssistanceOutcome> {
  return prisma.$transaction(async (tx) => {
    // One request at a time per device and product (double tap, retried post): the lock is released at commit.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`assistance:${input.sessionId}:${input.productId}`}))::text AS locked`;
    // Sequential: a transaction runs on one connection.
    const product = await tx.product.findFirst({ where: { id: input.productId, status: "ACTIVE" }, select: { id: true } });
    const store = await tx.store.findUnique({ where: { slug: input.storeSlug }, select: { id: true } });
    if (!product || !store) return { status: "unavailable" };
    const previous = await tx.assistanceRequest.findFirst({
      where: { productId: input.productId, sessionId: input.sessionId, status: "OPEN", createdAt: { gte: new Date(input.now - ASSISTANCE_DEDUPE_MS) } },
      select: { createdAt: true },
    });
    if (previous) return { status: "already", at: previous.createdAt };
    const created = await tx.assistanceRequest.create({
      data: { productId: input.productId, storeId: store.id, sessionId: input.sessionId },
      select: { createdAt: true },
    });
    await tx.event.create({ data: { type: "ASSISTANCE_REQUEST", mode: "STORE", productId: input.productId, sessionId: input.sessionId } });
    return { status: "created", at: created.createdAt };
  });
}

/** Admin queue: open requests first (oldest first), then the 30 most recently handled. */
export async function listAssistance() {
  const select = {
    id: true,
    status: true,
    createdAt: true,
    handledAt: true,
    storeId: true,
    product: { select: { title: true, sku: true, slug: true, locations: { select: { storeId: true, zone: true, verified: true } } } },
    store: { select: { name: true } },
  } satisfies Prisma.AssistanceRequestSelect;
  const [open, done] = await Promise.all([
    prisma.assistanceRequest.findMany({ where: { status: "OPEN" }, orderBy: { createdAt: "asc" }, take: 200, select }),
    prisma.assistanceRequest.findMany({ where: { status: "DONE" }, orderBy: { handledAt: "desc" }, take: 30, select }),
  ]);
  // The zone in the request's own store (indicative unless verified).
  const withZone = (r: (typeof open)[number]) => ({ ...r, zone: r.product.locations.find((l) => l.storeId === r.storeId) ?? null });
  return { open: open.map(withZone), done: done.map(withZone) };
}

/** Marks a request handled; false when it does not exist or was already handled. */
export async function markAssistanceHandled(id: string, now: number) {
  const { count } = await prisma.assistanceRequest.updateMany({ where: { id, status: "OPEN" }, data: { status: "DONE", handledAt: new Date(now) } });
  return count === 1;
}
