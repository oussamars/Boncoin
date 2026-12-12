import { z } from "zod";
import { idSchema } from "@/lib/ids";
import { MAX_CART_LINES, MAX_QTY } from "@/lib/limits";

/**
 * Moroccan phone number → "0612345678". Accepts spaces, dots, dashes and the +212 / 00212 prefixes.
 * Mobile (06, 07) and fixed (05) lines; null otherwise.
 */
export function normalizeMoroccanPhone(input: string): string | null {
  const compact = input.replace(/[\s.\-() ]/g, "").replace(/^(\+|00)212/, "0");
  return /^0[5-7]\d{8}$/.test(compact) ? compact : null;
}

/** "0612345678" → "06 12 34 56 78". */
export function formatPhone(phone: string): string {
  return phone.replace(/(\d{2})(?=\d)/g, "$1 ").trim();
}

const text = (min: number, max: number, tooShort: string) =>
  z
    .string()
    .trim()
    .min(min, tooShort)
    .max(max, `${max} caractères au maximum.`);

export const checkoutSchema = z
  .object({
    name: text(2, 80, "Indiquez votre nom."),
    phone: z.string().transform((v, ctx) => normalizeMoroccanPhone(v) ?? (ctx.addIssue({ code: "custom", message: "Ce numéro ne correspond pas à un numéro marocain." }), z.NEVER)),
    email: z.union([z.literal(""), z.email("Adresse e-mail invalide.").max(120)]),
    fulfillment: z.enum(["PICKUP", "DELIVERY"], "Choisissez le retrait ou la livraison."),
    city: z.string().trim().max(60, "60 caractères au maximum."),
    address: z.string().trim().max(200, "200 caractères au maximum."),
  })
  .superRefine((f, ctx) => {
    for (const [path, message] of deliveryProblems(f)) ctx.addIssue({ code: "custom", path: [path], message });
  });

export type CheckoutForm = z.infer<typeof checkoutSchema>;
export type CheckoutField = keyof z.input<typeof checkoutSchema>;

function deliveryProblems(f: { fulfillment?: unknown; city?: unknown; address?: unknown }): [CheckoutField, string][] {
  if (f.fulfillment !== "DELIVERY") return [];
  const len = (v: unknown) => (typeof v === "string" ? v.trim().length : 0);
  const problems: [CheckoutField, string][] = [];
  if (len(f.city) < 2) problems.push(["city", "Indiquez la ville de livraison."]);
  if (len(f.address) < 5) problems.push(["address", "Indiquez l'adresse de livraison."]);
  return problems;
}

/** Validates the whole form and reports every field at once (Zod skips the delivery rule while other fields fail). */
export function parseCheckout(values: Record<string, unknown>): { ok: true; data: CheckoutForm } | { ok: false; errors: Partial<Record<CheckoutField, string>> } {
  const parsed = checkoutSchema.safeParse(values);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: Partial<Record<CheckoutField, string>> = {};
  for (const issue of parsed.error.issues) errors[issue.path[0] as CheckoutField] ??= issue.message;
  for (const [field, message] of deliveryProblems(values)) errors[field] ??= message;
  return { ok: false, errors };
}

/** Lines as sent by the checkout page: variant ids and quantities only (prices are always read on the server). */
export const orderLinesSchema = z
  .array(z.object({ variantId: idSchema, quantity: z.number().int().min(1).max(MAX_QTY) }))
  .min(1)
  .max(MAX_CART_LINES)
  .refine((lines) => new Set(lines.map((l) => l.variantId)).size === lines.length, "Article en double.");
