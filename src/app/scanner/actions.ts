"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";

const refSchema = z.string().trim().min(2).max(20).regex(/^[a-z0-9-]+$/i);

/** Reference lookup: redirects to the product, or to search when the reference is unknown. */
export async function lookupReference(formData: FormData) {
  const parsed = refSchema.safeParse(formData.get("ref"));
  if (!parsed.success) redirect("/search");
  const found = await prismaCatalog.findBySku(parsed.data);
  redirect(found ? `/products/${found.slug}` : `/search?q=${encodeURIComponent(parsed.data)}`);
}
