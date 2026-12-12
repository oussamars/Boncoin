"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";
import { limitRequest } from "@/lib/rate-limit";

const refSchema = z.string().trim().min(2).max(20).regex(/^[a-z0-9-]+$/i);

export type LookupState = { error: string | null };

/** Reference lookup: opens the product, or search results when the reference is unknown. */
export async function lookupReference(_prev: LookupState, formData: FormData): Promise<LookupState> {
  const rate = limitRequest("referenceLookup", await headers());
  if (!rate.allowed) return { error: `Trop de recherches d'affilée. Réessayez dans ${rate.retryAfterSeconds} s.` };
  const parsed = refSchema.safeParse(formData.get("ref"));
  if (!parsed.success) return { error: "Saisissez une référence composée de lettres, chiffres et tirets, par exemple BC-0034." };
  const found = await prismaCatalog.findBySku(parsed.data);
  redirect(found ? `/products/${found.slug}` : `/search?q=${encodeURIComponent(parsed.data)}`);
}
