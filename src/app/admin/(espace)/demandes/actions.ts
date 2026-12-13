"use server";
import { refresh } from "next/cache";
import { connection } from "next/server";
import { headers } from "next/headers";
import { markAssistanceHandled } from "@/lib/assistance";
import { requireAdminForAction } from "@/lib/admin/session";
import { idSchema } from "@/lib/ids";
import { limitRequest } from "@/lib/rate-limit";

/** "Marquer comme traitée": a request already handled (or removed by a reseed) simply leaves the open list. */
export async function markHandledAction(formData: FormData) {
  await requireAdminForAction("/admin/demandes");
  if (!limitRequest("adminWrite", await headers()).allowed) return;
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) return;
  await connection();
  await markAssistanceHandled(id.data, Date.now());
  refresh();
}
