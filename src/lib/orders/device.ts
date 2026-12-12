import { idSchema } from "@/lib/ids";

/** Orders placed from this browser: only it can open their confirmation page (it shows contact details). */
export const ORDERS_COOKIE = "bc_orders";
const MAX_REMEMBERED = 10;

export function rememberedOrders(value: string | undefined): string[] {
  return (value ?? "").split(".").filter((id) => idSchema.safeParse(id).success).slice(0, MAX_REMEMBERED);
}

export function rememberOrder(value: string | undefined, id: string) {
  const ids = [id, ...rememberedOrders(value).filter((x) => x !== id)].slice(0, MAX_REMEMBERED);
  return {
    name: ORDERS_COOKIE,
    value: ids.join("."),
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 24 * 3600,
  };
}
