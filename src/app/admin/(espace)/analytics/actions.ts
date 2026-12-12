"use server";
import { refresh } from "next/cache";
import { headers } from "next/headers";
import { deleteAllEvents } from "@/lib/analytics/queries";
import { currentAdmin, SESSION_EXPIRED } from "@/lib/admin/session";
import { limitRequest } from "@/lib/rate-limit";

export interface ResetState {
  ok: boolean;
  message: string | null;
}

export async function resetEvents(_prev: ResetState, formData: FormData): Promise<ResetState> {
  if (!(await currentAdmin())) return { ok: false, message: SESSION_EXPIRED };
  if (!limitRequest("adminWrite", await headers()).allowed) return { ok: false, message: "Trop de modifications d'affilée : réessayez dans une minute." };
  if (formData.get("confirm") !== "oui") return { ok: false, message: "Cochez la case pour confirmer la remise à zéro." };
  const n = await deleteAllEvents();
  refresh();
  return { ok: true, message: `${n} événement${n > 1 ? "s" : ""} supprimé${n > 1 ? "s" : ""}. Les commandes et les étiquettes sont conservées.` };
}
