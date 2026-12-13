"use server";
import { updateTag } from "next/cache";
import { cookies, headers } from "next/headers";
import { z } from "zod";
import { CATALOG_TAG } from "@/lib/catalog/queries";
import { recordEvent } from "@/lib/events";
import { orderLinesSchema, parseCheckout, type CheckoutField } from "@/lib/orders/form";
import { placeDemoOrder } from "@/lib/orders/create";
import { ORDERS_COOKIE, rememberOrder } from "@/lib/orders/device";
import { limitRequest } from "@/lib/rate-limit";
import { eventMode, SESSION_COOKIE, STORE_COOKIE } from "@/lib/store-mode";

export type CheckoutState =
  | { status: "idle" }
  | { status: "error"; message: string; errors: Partial<Record<CheckoutField, string>>; values: Partial<Record<CheckoutField, string>>; requote?: boolean }
  | { status: "placed"; orderId: string };

const FIELDS: CheckoutField[] = ["name", "phone", "email", "fulfillment", "city", "address"];

/** Places a demo order: no payment, no message sent, no real preparation. */
export async function placeOrder(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "").slice(0, 300)])) as Record<CheckoutField, string>;
  const fail = (message: string, extra: Partial<Extract<CheckoutState, { status: "error" }>> = {}): CheckoutState => ({ status: "error", message, errors: {}, values, ...extra });

  if (!limitRequest("checkout", await headers()).allowed) return fail("Trop de commandes envoyées depuis cette connexion. Réessayez dans une minute.");

  const form = parseCheckout(values);
  if (!form.ok) return fail("Vérifiez les champs signalés.", { errors: form.errors });
  let rawLines: unknown;
  try {
    rawLines = JSON.parse(String(formData.get("lines") ?? ""));
  } catch {
    rawLines = null;
  }
  const lines = orderLinesSchema.safeParse(rawLines);
  const expected = z.coerce.number().int().min(1).safeParse(formData.get("expected"));
  if (!lines.success || !expected.success) return fail("Votre panier n'a pas pu être lu : rechargez la page puis réessayez.", { requote: true });

  const result = await placeDemoOrder(form.data, lines.data, expected.data);
  if (!result.ok) {
    const p = result.problem;
    return fail(
      p.kind === "stock"
        ? p.available > 0
          ? `Il ne reste que ${p.available} « ${p.title} » : ajustez la quantité dans le panier.`
          : `« ${p.title} » vient d'être épuisé : retirez-le du panier pour continuer.`
        : "Un prix ou un article a changé depuis l'affichage du récapitulatif. Il est à jour : vérifiez-le, puis validez à nouveau.",
      { requote: true },
    );
  }

  updateTag(CATALOG_TAG); // stock shown on product pages changed
  const jar = await cookies();
  jar.set(rememberOrder(jar.get(ORDERS_COOKIE)?.value, result.id));
  await recordEvent({ type: "CHECKOUT_DEMO", mode: await eventMode(jar.get(STORE_COOKIE)?.value), sessionId: jar.get(SESSION_COOKIE)?.value });
  return { status: "placed", orderId: result.id };
}
