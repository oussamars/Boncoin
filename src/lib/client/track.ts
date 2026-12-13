"use client";

export type TrackedEvent = "PRODUCT_VIEW" | "COMPARE" | "ADD_TO_CART";

/** Beacons still on their way. The first one of a visit may be the request that creates the anonymous session cookie. */
const inFlight = new Set<Promise<unknown>>();

/** Anonymous measurement beacon. Never blocks or fails the customer's action. */
export function track(type: TrackedEvent, productIds: string[]) {
  if (!productIds.length) return;
  const sent = fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, productIds }), keepalive: true })
    .catch(() => {})
    .finally(() => inFlight.delete(sent));
  inFlight.add(sent);
}

/**
 * Resolves once the beacons already sent have answered (at most `maxMs`). A request that also records an event (the
 * assistant) waits for it, so both share the session cookie the first beacon sets, instead of each creating one and
 * splitting one visit into two sessions.
 */
export function tracksSettled(maxMs = 1500): Promise<void> {
  if (!inFlight.size) return Promise.resolve();
  return Promise.race([Promise.allSettled([...inFlight]).then(() => {}), new Promise<void>((resolve) => setTimeout(resolve, maxMs))]);
}
