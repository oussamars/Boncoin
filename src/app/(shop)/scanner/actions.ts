"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";
import { normalizeQrCode } from "@/lib/qr/code";
import { openLabel } from "@/lib/qr/open-label";
import { SESSION_COOKIE, sessionCookie, STORE_COOKIE, visitCookie } from "@/lib/store-mode";
import { limitRequest } from "@/lib/rate-limit";

const refSchema = z.string().trim().min(2).max(20).regex(/^[a-z0-9-]+$/i);

export type LookupState = { error: string | null };

/**
 * Typed reference: a product SKU opens the product; a label code opens it like a scan (store mode, recorded
 * as typed); anything else is searched.
 */
export async function lookupReference(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const rate = limitRequest("referenceLookup", await headers());
  if (!rate.allowed) return { error: `Trop de recherches d'affilée. Réessayez dans ${rate.retryAfterSeconds} s.` };
  const parsed = refSchema.safeParse(formData.get("ref"));
  if (!parsed.success) return { error: "Saisissez une référence ou un code composé de lettres, chiffres et tirets, par exemple BC-0034 ou K22P8P." };
  const found = await prismaCatalog.findBySku(parsed.data);
  if (found) redirect(`/products/${found.slug}`);
  const code = normalizeQrCode(parsed.data);
  if (code) {
    const jar = await cookies();
    const outcome = await openLabel(code, jar.get(SESSION_COOKIE)?.value, "saisie");
    if (outcome.ok) {
      jar.set(SESSION_COOKIE, outcome.sessionId, sessionCookie);
      if (outcome.storeSlug) jar.set(STORE_COOKIE, outcome.storeSlug, visitCookie);
      redirect(outcome.path);
    }
    // A retired label says so; an unknown code is more likely a typo or a product name: search it.
    if (outcome.path.includes("etat=inactif")) redirect(outcome.path);
  }
  redirect(`/search?q=${encodeURIComponent(parsed.data)}`);
}
