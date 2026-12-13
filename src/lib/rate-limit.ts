import { createHash } from "node:crypto";

/**
 * Fixed-window rate limiter, in memory. Good enough for the single-instance demo; on several
 * instances each keeps its own counters (a shared store such as Redis is the production path).
 * Client addresses are hashed and only kept in memory for the window: never logged or persisted.
 */
export interface RateRule {
  /** Requests allowed per window. */
  limit: number;
  windowMs: number;
}

/**
 * Limits are per network address, and shoppers on the store Wi-Fi share one: they are sized for a full shop
 * (dozens of people tapping +/- in their carts), while still stopping scripted floods.
 */
export const RATE_RULES = {
  productsRead: { limit: 600, windowMs: 60_000 },
  cartQuote: { limit: 600, windowMs: 60_000 },
  referenceLookup: { limit: 120, windowMs: 60_000 },
  // One request per pause in typing (debounced), so a full store stays far below this.
  searchSuggest: { limit: 600, windowMs: 60_000 },
  // Label scans: a whole shop on one Wi-Fi address scans far less than this.
  qrScan: { limit: 300, windowMs: 60_000 },
  storeMode: { limit: 120, windowMs: 60_000 },
  // Anonymous measurement beacons: a few per page viewed.
  events: { limit: 600, windowMs: 60_000 },
  // Assistant questions: people type, so a shop's shared address stays well below this.
  assistant: { limit: 120, windowMs: 60_000 },
  // Gemini answers (each one can make several API calls): per address, and for the whole server. Past either,
  // the question is answered in demo mode rather than refused.
  assistantIa: { limit: 8, windowMs: 60_000 },
  assistantIaGlobal: { limit: 30, windowMs: 60_000 },
  // Demo orders: a few per person; a shop's shared address stays well below this.
  checkout: { limit: 30, windowMs: 60_000 },
  // "Demander un vendeur" (store mode, demo queue). Phones on the shop's Wi-Fi share one address; duplicates are
  // already refused per device and product, so this only stops floods.
  assistance: { limit: 60, windowMs: 60_000 },
  // Password guessing: a handful of tries per minute and address.
  adminLogin: { limit: 10, windowMs: 60_000 },
  adminWrite: { limit: 300, windowMs: 60_000 },
  // "Tester Gemini" in the admin diagnostic: real API calls on the assistant's key and quota.
  geminiTest: { limit: 5, windowMs: 60_000 },
} satisfies Record<string, RateRule>;

/** Upper bound on tracked keys, so rotating addresses cannot grow memory without limit. */
const MAX_KEYS = 10_000;

export type RateBucket = keyof typeof RATE_RULES;

const windows = new Map<string, { count: number; resetAt: number }>();
let lastSweep = 0;

export function checkRate(bucket: string, clientKey: string, rule: RateRule, now = Date.now()) {
  if (now - lastSweep > 60_000) {
    for (const [k, w] of windows) if (w.resetAt <= now) windows.delete(k);
    lastSweep = now;
  }
  const key = `${bucket}:${clientKey}`;
  let w = windows.get(key);
  if (!w && windows.size >= MAX_KEYS) {
    for (const [k, old] of windows) if (old.resetAt <= now) windows.delete(k);
    // Still full: refuse new keys until windows expire (fails closed under a flood of fresh addresses).
    if (windows.size >= MAX_KEYS) return { allowed: false, retryAfterSeconds: Math.ceil(rule.windowMs / 1000) };
  }
  if (!w || w.resetAt <= now) {
    w = { count: 0, resetAt: now + rule.windowMs };
    windows.set(key, w);
  }
  w.count += 1;
  const allowed = w.count <= rule.limit;
  return { allowed, retryAfterSeconds: allowed ? 0 : Math.ceil((w.resetAt - now) / 1000) };
}

/**
 * Anonymous client key. Prefers `x-real-ip`, which the hosting platform (Vercel) sets itself; otherwise the
 * LAST `x-forwarded-for` hop, the one appended by the nearest proxy. The first hop is client-supplied and spoofable.
 */
export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((s) => s.trim()).filter(Boolean);
  const ip = headers.get("x-real-ip")?.trim() || forwarded?.at(-1) || "unknown";
  return createHash("sha256").update(ip).digest("base64url").slice(0, 16);
}

export function limitRequest(bucket: RateBucket, headers: Headers) {
  return checkRate(bucket, clientKey(headers), RATE_RULES[bucket]);
}

/** One shared window for the whole server (e.g. a cap on calls to a paid API). */
export function limitGlobal(bucket: RateBucket) {
  return checkRate(bucket, "server", RATE_RULES[bucket]);
}

export function tooManyRequests(retryAfterSeconds: number) {
  return Response.json(
    { error: "Trop de requêtes. Patientez un instant, puis réessayez." },
    { status: 429, headers: { "Retry-After": String(retryAfterSeconds), "Cache-Control": "no-store" } },
  );
}

/** Test helper. */
export function resetRateLimits() {
  windows.clear();
}
