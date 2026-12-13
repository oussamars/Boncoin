"use server";
import { randomUUID } from "node:crypto";
import { connection } from "next/server";
import { cookies, headers } from "next/headers";
import { ASSISTANCE_DEDUPE_MS, requestAssistance, shopTime } from "@/lib/assistance";
import { idSchema } from "@/lib/ids";
import { UUID } from "@/lib/qr/open-label";
import { limitRequest } from "@/lib/rate-limit";
import { getStoreMode, SESSION_COOKIE, sessionCookie } from "@/lib/store-mode";

export type AssistanceState = { ok: boolean; message: string | null };

/** "Demander un vendeur": a demo-only queue entry (see requestAssistance). Store mode only; nobody is notified. */
export async function askForAssistance(_prev: AssistanceState, formData: FormData): Promise<AssistanceState> {
  if (!limitRequest("assistance", await headers()).allowed) return { ok: false, message: "Trop de demandes d'affilée. Réessayez dans une minute." };
  const productId = idSchema.safeParse(formData.get("productId"));
  if (!productId.success) return { ok: false, message: "Produit inconnu : rechargez la page." };
  const store = await getStoreMode();
  if (!store) return { ok: false, message: "La demande d'un vendeur n'est possible qu'en mode magasin, après le scan d'une étiquette." };

  const jar = await cookies();
  const existing = jar.get(SESSION_COOKIE)?.value;
  const sessionId = existing && UUID.test(existing) ? existing : randomUUID();
  await connection();
  const outcome = await requestAssistance({ productId: productId.data, storeSlug: store.slug, sessionId, now: Date.now() });
  jar.set(SESSION_COOKIE, sessionId, sessionCookie);

  if (outcome.status === "unavailable") return { ok: false, message: "Ce produit n'est plus en vente : la demande n'a pas été enregistrée." };
  const minutes = ASSISTANCE_DEDUPE_MS / 60_000;
  return {
    ok: true,
    message:
      outcome.status === "already"
        ? `Votre demande de ${shopTime(outcome.at)} est déjà dans la file de démonstration (une par produit toutes les ${minutes} minutes).`
        : `Demande ajoutée à ${shopTime(outcome.at)} à la file de démonstration. Aucun vendeur n'est réellement prévenu : en magasin, adressez-vous à l'accueil.`,
  };
}
