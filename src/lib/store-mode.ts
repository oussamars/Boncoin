import "server-only";
import { cookies } from "next/headers";
import { getStore } from "@/lib/catalog/queries";

/**
 * Store mode is presentation only (emphasis on comparison and explanations). It is never used for authorisation
 * or pricing, and it does not prove the visitor is in the shop. Set by scanning a label, for STORE_VISIT_SECONDS.
 */
export const STORE_COOKIE = "bc_store";
/** Anonymous random session id for privacy-minimised events: a device until 30 minutes without activity. */
export const SESSION_COOKIE = "bc_sid";
export const SESSION_SECONDS = 30 * 60;
export const STORE_VISIT_SECONDS = 2 * 60 * 60;

export const visitCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: STORE_VISIT_SECONDS,
} as const;

/** Renewed with each recorded event, so a session ends after 30 minutes of inactivity. */
export const sessionCookie = { ...visitCookie, maxAge: SESSION_SECONDS } as const;

/** Event mode from the store cookie: STORE only when it names the real store, exactly as the page decides. */
export async function eventMode(storeCookie: string | undefined): Promise<"STORE" | "ONLINE"> {
  if (!storeCookie) return "ONLINE";
  return (await getStore())?.slug === storeCookie ? "STORE" : "ONLINE";
}

/** The store whose label was scanned, while the visit lasts; null online. Reads cookies: call under <Suspense>. */
export async function getStoreMode() {
  const slug = (await cookies()).get(STORE_COOKIE)?.value;
  if (!slug) return null;
  const store = await getStore();
  return store && store.slug === slug ? store : null;
}
