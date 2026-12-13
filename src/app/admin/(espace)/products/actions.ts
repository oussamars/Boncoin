"use server";
import { headers } from "next/headers";
import { updateTag } from "next/cache";
import { z } from "zod";
import { getAdminProduct, moveAdminImage, updateAdminProduct } from "@/lib/catalog/admin";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { currentAdmin, requireAdminForAction, SESSION_EXPIRED } from "@/lib/admin/session";
import { idSchema } from "@/lib/ids";
import { formatPrice, parseAmountToMinor } from "@/lib/money";
import { limitRequest } from "@/lib/rate-limit";

export type SaveState = {
  status: "idle" | "saved" | "error";
  message: string | null;
  errors: Partial<Record<string, string>>;
  /** What was submitted, so a rejected form keeps the typed values (React resets action forms). */
  values?: Record<string, string>;
  savedAt?: string;
};

const submitted = (formData: FormData) =>
  Object.fromEntries([...formData.entries()].filter(([k, v]) => typeof v === "string" && !k.startsWith("$")).map(([k, v]) => [k, String(v).slice(0, 200)]));

const MAX_STOCK = 99_999;

const formSchema = z.object({
  id: idSchema,
  title: z.string().trim().min(3, "Au moins 3 caractères.").max(120, "120 caractères maximum."),
  subtitle: z.string().trim().max(160, "160 caractères maximum."),
  status: z.enum(["ACTIVE", "DRAFT", "ARCHIVED"]),
  price: z.string().max(30),
  compareAt: z.string().max(30),
  categoryId: idSchema,
});

export async function saveProduct(_prev: SaveState, formData: FormData): Promise<SaveState> {
  if (!(await currentAdmin())) return { status: "error", message: SESSION_EXPIRED, errors: {}, values: submitted(formData) };
  const rate = limitRequest("adminWrite", await headers());
  if (!rate.allowed) return { status: "error", message: `Trop de modifications d'affilée. Réessayez dans ${rate.retryAfterSeconds} s.`, errors: {} };

  const parsed = formSchema.safeParse(Object.fromEntries(["id", "title", "subtitle", "status", "price", "compareAt", "categoryId"].map((k) => [k, formData.get(k) ?? ""])));
  if (!parsed.success) {
    const errors: SaveState["errors"] = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { status: "error", message: "Corrigez les champs signalés.", errors, values: submitted(formData) };
  }
  const f = parsed.data;
  const current = await getAdminProduct(f.id);
  if (!current) return { status: "error", message: "Ce produit n'existe plus.", errors: {} };

  const errors: SaveState["errors"] = {};
  const priceMinor = parseAmountToMinor(f.price);
  if (priceMinor === null) errors.price = "Saisissez un prix en dirhams, par exemple 8990 ou 8 990,50.";
  const compareAtMinor = f.compareAt.trim() ? parseAmountToMinor(f.compareAt) : null;
  if (f.compareAt.trim() && compareAtMinor === null) errors.compareAt = "Saisissez un montant, ou laissez vide.";
  // A crossed-out price must be a genuine discount for every version (design rule: no fake promotions).
  else if (compareAtMinor !== null && priceMinor !== null) {
    const highest = Math.max(priceMinor, ...current.variants.map((v) => v.ownPriceMinor ?? 0));
    if (compareAtMinor <= priceMinor) errors.compareAt = "Le prix barré doit être supérieur au prix de vente.";
    else if (compareAtMinor <= highest) errors.compareAt = `Le prix barré doit dépasser le prix de chaque version (la plus chère : ${formatPrice(highest)}).`;
  }
  if (!current.categories.some((c) => c.id === f.categoryId)) errors.categoryId = "Choisissez un rayon de la liste.";
  if (!current.storeId) return { status: "error", message: "Aucun magasin n'est configuré : le stock ne peut pas être enregistré.", errors: {}, values: submitted(formData) };

  const stock: Record<string, number> = {};
  for (const v of current.variants) {
    const raw = String(formData.get(`stock:${v.id}`) ?? "").trim();
    const n = /^\d{1,5}$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isInteger(n) || n > MAX_STOCK) errors[`stock:${v.id}`] = `Un nombre entier de 0 à ${MAX_STOCK}.`;
    else stock[v.id] = n;
  }
  if (Object.keys(errors).length) return { status: "error", message: "Corrigez les champs signalés.", errors, values: submitted(formData) };

  await updateAdminProduct(f.id, {
    title: f.title,
    subtitle: f.subtitle || null,
    status: f.status,
    priceMinor: priceMinor!,
    compareAtMinor,
    categoryId: f.categoryId,
    stock,
    storeId: current.storeId,
  });
  updateTag(CATALOG_TAG);
  return { status: "saved", message: "Modifications enregistrées : elles s'affichent en ligne et en magasin.", errors: {}, savedAt: new Date().toISOString() };
}

const moveSchema = z.object({ productId: idSchema, imageId: z.string().regex(/^[a-z0-9_-]{3,40}$/i), direction: z.enum(["up", "down"]) });

export async function moveImage(formData: FormData) {
  const productId = String(formData.get("productId") ?? "");
  await requireAdminForAction(idSchema.safeParse(productId).success ? `/admin/products/${productId}` : "/admin/products");
  const rate = limitRequest("adminWrite", await headers());
  if (!rate.allowed) return;
  const parsed = moveSchema.safeParse({ productId: formData.get("productId"), imageId: formData.get("imageId"), direction: formData.get("direction") });
  if (!parsed.success) return;
  await moveAdminImage(parsed.data.productId, parsed.data.imageId, parsed.data.direction);
  updateTag(CATALOG_TAG);
}
