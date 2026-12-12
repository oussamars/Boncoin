"use client";
import { useEffect, useState } from "react";
import type { CartLineData } from "@/lib/catalog/types";
import { fetchJson, isAbort, requestErrorMessage } from "@/lib/client/fetch-json";
import { setCartQuantity, useCart, type CartLine } from "@/lib/client/local-store";

export interface Quote {
  lines: (CartLineData & { quantity: number; requestedQuantity: number; lineTotalMinor: number; issue: "out" | "reduced" | null })[];
  removed: string[];
  subtotalMinor: number;
}

/**
 * The device cart priced by the server. Each quote and error is tagged with the cart it was computed for (`key`),
 * so an outdated one is never shown as current. Variants that no longer exist are dropped from the cart.
 */
export function useCartQuote() {
  const cart = useCart();
  const [result, setResult] = useState<{ key: string; attempt: number; quote: Quote } | null>(null);
  const [error, setError] = useState<{ key: string; message: string } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(cart);

  useEffect(() => {
    if (!cart.length) return;
    const controller = new AbortController();
    fetchJson<Quote>("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines: cart }), signal: controller.signal })
      .then((q) => {
        setError(null);
        setResult({ key, attempt, quote: q });
        q.removed.forEach((id) => setCartQuantity(id, 0));
      })
      .catch((err) => {
        if (!isAbort(err)) setError({ key, message: requestErrorMessage(err, "calculer votre panier") });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, attempt]);

  return {
    cart: cart as CartLine[],
    key,
    result,
    /** The quote shown is not the answer for the current cart and attempt yet: never submit its total. */
    stale: !result || result.key !== key || result.attempt !== attempt,
    error: error?.key === key ? error.message : null,
    /** Asks the server again (after an error, or when the server refused an order because something changed). */
    requote: () => {
      setError(null);
      setAttempt((n) => n + 1);
    },
  };
}
