"use client";

export type TrackedEvent = "PRODUCT_VIEW" | "COMPARE" | "ADD_TO_CART";

/** Anonymous measurement beacon. Never blocks or fails the customer's action. */
export function track(type: TrackedEvent, productIds: string[]) {
  if (!productIds.length) return;
  fetch("/api/events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type, productIds }), keepalive: true }).catch(
    () => {},
  );
}
