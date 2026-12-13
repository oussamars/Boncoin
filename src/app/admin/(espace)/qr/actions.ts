"use server";
import { headers } from "next/headers";
import { refresh } from "next/cache";
import { z } from "zod";
import { currentAdmin, requireAdminForAction, SESSION_EXPIRED } from "@/lib/admin/session";
import { normalizeQrCode } from "@/lib/qr/code";
import { createLabel, findProductBySku, remapLabel, setLabelActive } from "@/lib/qr/admin";
import { limitRequest } from "@/lib/rate-limit";

export type LabelState = { ok: boolean; message: string | null; sku?: string };

const skuSchema = z.string().trim().min(2).max(30).regex(/^[a-z0-9-]+$/i);
const codeSchema = z.string().transform((s, ctx) => normalizeQrCode(s) ?? (ctx.addIssue({ code: "custom", message: "code" }), z.NEVER));

async function guard(): Promise<LabelState | null> {
  if (!(await currentAdmin())) return { ok: false, message: SESSION_EXPIRED };
  const rate = limitRequest("adminWrite", await headers());
  return rate.allowed ? null : { ok: false, message: `Trop de modifications d'affilée. Réessayez dans ${rate.retryAfterSeconds} s.` };
}

async function productFor(raw: FormDataEntryValue | null) {
  const sku = skuSchema.safeParse(raw);
  if (!sku.success) return { error: "Saisissez la référence du produit, par exemple BC-0034." } as const;
  const product = await findProductBySku(sku.data);
  if (!product) return { error: `Aucun produit avec la référence ${sku.data.toUpperCase()}.` } as const;
  return { product } as const;
}

export async function createLabelAction(_prev: LabelState, formData: FormData): Promise<LabelState> {
  const blocked = await guard();
  if (blocked) return blocked;
  const found = await productFor(formData.get("sku"));
  if ("error" in found) return { ok: false, message: found.error!, sku: String(formData.get("sku") ?? "").slice(0, 30) };
  const code = await createLabel(found.product.id, found.product.sku);
  refresh();
  return {
    ok: true,
    message: `Étiquette ${code} créée pour ${found.product.title}.${found.product.status !== "ACTIVE" ? " Ce produit n'est pas en vente : le scan affichera « étiquette plus active »." : ""}`,
  };
}

export async function remapLabelAction(_prev: LabelState, formData: FormData): Promise<LabelState> {
  const blocked = await guard();
  if (blocked) return blocked;
  const code = codeSchema.safeParse(formData.get("code"));
  if (!code.success) return { ok: false, message: "Étiquette inconnue." };
  const found = await productFor(formData.get("sku"));
  if ("error" in found) return { ok: false, message: found.error!, sku: String(formData.get("sku") ?? "").slice(0, 30) };
  if (!(await remapLabel(code.data, found.product.id, found.product.sku))) return { ok: false, message: `L'étiquette ${code.data} n'existe plus.` };
  refresh();
  return {
    ok: true,
    message:
      found.product.status === "ACTIVE"
        ? `L'étiquette ${code.data} ouvre maintenant ${found.product.title}.`
        : `L'étiquette ${code.data} pointe vers ${found.product.title}, qui n'est pas en vente : le scan affichera « étiquette plus active ».`,
  };
}

export async function toggleLabelAction(formData: FormData) {
  await requireAdminForAction("/admin/qr");
  if (!limitRequest("adminWrite", await headers()).allowed) return;
  const code = codeSchema.safeParse(formData.get("code"));
  const active = z.enum(["0", "1"]).safeParse(formData.get("active"));
  if (!code.success || !active.success) return;
  await setLabelActive(code.data, active.data === "1"); // a label removed meanwhile simply disappears from the list
  refresh();
}
