"use server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { limitRequest } from "@/lib/rate-limit";
import { safeReturnPath } from "@/lib/safe-path";
import { STORE_COOKIE } from "@/lib/store-mode";

/** "Passer en mode en ligne": ends the store visit on this device; cart and favorites are untouched. */
export async function leaveStoreMode(formData: FormData) {
  const rate = limitRequest("storeMode", await headers());
  const to = safeReturnPath(formData.get("path"));
  if (rate.allowed) (await cookies()).delete(STORE_COOKIE);
  redirect(to);
}
