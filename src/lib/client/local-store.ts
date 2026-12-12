"use client";
/**
 * Minimal persistent stores (localStorage + useSyncExternalStore), shared across tabs.
 * Only ids and quantities are stored; prices and stock are always re-read from the server.
 */
import { useSyncExternalStore } from "react";
import { z } from "zod";
import { MAX_CART_LINES, MAX_FAVORITES, MAX_QTY } from "@/lib/limits";

function createStore<T>(key: string, schema: z.ZodType<T>, fallback: T) {
  let cache: T = fallback;
  let loaded = false;
  const listeners = new Set<() => void>();

  function read(): T {
    if (loaded) return cache;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      const parsed = raw ? schema.safeParse(JSON.parse(raw)) : null;
      cache = parsed?.success ? parsed.data : fallback;
    } catch {
      cache = fallback;
    }
    return cache;
  }

  function set(next: T) {
    cache = next;
    loaded = true;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* storage full or disabled: keep in memory */
    }
    listeners.forEach((l) => l());
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) {
        loaded = false;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  }

  function useValue(): T {
    return useSyncExternalStore(subscribe, read, () => fallback);
  }

  return { read, set, useValue };
}

// ── Favorites ────────────────────────────────────────────────
const favoritesSchema = z.array(z.string().max(40)).max(MAX_FAVORITES);
const EMPTY: string[] = [];
export const favoritesStore = createStore("bc:favorites:v1", favoritesSchema, EMPTY);

export function useFavorites() {
  return favoritesStore.useValue();
}

export function toggleFavorite(productId: string): boolean {
  const current = favoritesStore.read();
  const isFav = current.includes(productId);
  // Newest first; past the limit the oldest favorite is dropped.
  favoritesStore.set(isFav ? current.filter((id) => id !== productId) : [productId, ...current].slice(0, MAX_FAVORITES));
  return !isFav;
}

/** Drops favorites the catalog no longer has (deleted or archived products). */
export function pruneFavorites(existing: Set<string>) {
  const current = favoritesStore.read();
  const kept = current.filter((id) => existing.has(id));
  if (kept.length !== current.length) favoritesStore.set(kept);
}

// ── Cart ─────────────────────────────────────────────────────
export { MAX_QTY };
const cartSchema = z
  .array(z.object({ variantId: z.string().max(40), quantity: z.number().int().min(1).max(MAX_QTY) }))
  .max(MAX_CART_LINES);
export type CartLine = z.infer<typeof cartSchema>[number];
const EMPTY_CART: CartLine[] = [];
export const cartStore = createStore("bc:cart:v1", cartSchema, EMPTY_CART);

export function useCart() {
  return cartStore.useValue();
}

export function addToCart(variantId: string, quantity = 1) {
  const lines = cartStore.read();
  const existing = lines.find((l) => l.variantId === variantId);
  cartStore.set(
    existing
      ? lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, l.quantity + quantity) } : l))
      : [...lines, { variantId, quantity: Math.min(MAX_QTY, quantity) }],
  );
}

export function setCartQuantity(variantId: string, quantity: number) {
  const lines = cartStore.read();
  cartStore.set(
    quantity <= 0
      ? lines.filter((l) => l.variantId !== variantId)
      : lines.map((l) => (l.variantId === variantId ? { ...l, quantity: Math.min(MAX_QTY, quantity) } : l)),
  );
}

/** Puts a removed line back at its former position (undo). */
export function restoreCartLine(line: CartLine, index: number) {
  const lines = cartStore.read().filter((l) => l.variantId !== line.variantId);
  lines.splice(Math.min(index, lines.length), 0, line);
  cartStore.set(lines.slice(0, MAX_CART_LINES));
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.quantity, 0);
}

// ── Recent searches (this device only) ───────────────────────
const MAX_RECENT = 6;
const recentSchema = z.array(z.string().min(1).max(100)).max(MAX_RECENT);
const EMPTY_RECENT: string[] = [];
export const recentSearchesStore = createStore("bc:recent-searches:v1", recentSchema, EMPTY_RECENT);

export function useRecentSearches() {
  return recentSearchesStore.useValue();
}

/** Newest first, without duplicates (case and spacing ignored). */
export function rememberSearch(query: string) {
  const q = query.trim().replace(/\s+/g, " ").slice(0, 100);
  if (q.length < 2) return;
  const key = q.toLowerCase();
  recentSearchesStore.set([q, ...recentSearchesStore.read().filter((r) => r.toLowerCase() !== key)].slice(0, MAX_RECENT));
}

export function clearRecentSearches() {
  recentSearchesStore.set([]);
}
