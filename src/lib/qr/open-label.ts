import "server-only";
import { randomUUID } from "node:crypto";
import { recordEvent } from "@/lib/events";
import { normalizeQrCode } from "./code";
import { findQrLabel } from "./repository";

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export type LabelOutcome =
  | { ok: true; path: string; sessionId: string; storeSlug: string | null }
  | { ok: false; path: string };

/**
 * Shared by /q/CODE (camera scans) and the typed-code form: resolve the label at request time, record the scan
 * (anonymous session id only) and say where to go. Callers set the cookies on their own response.
 */
export async function openLabel(raw: string, previousSessionId: string | undefined, via?: "saisie"): Promise<LabelOutcome> {
  const code = normalizeQrCode(raw);
  const label = code ? await findQrLabel(code) : null;
  if (!code || !label || !label.active || !label.productSlug) {
    const shown = code ?? (/^[a-z0-9-]{1,20}$/i.test(raw) ? raw.toUpperCase() : "");
    // A real label that no longer leads anywhere (retired, or its product withdrawn from sale) says so.
    const params = new URLSearchParams({ etat: label ? "inactif" : "inconnu" });
    if (shown) params.set("code", shown);
    return { ok: false, path: `/scanner?${params}` };
  }
  const sessionId = previousSessionId && UUID.test(previousSessionId) ? previousSessionId : randomUUID();
  await recordEvent({ type: "QR_SCAN", mode: "STORE", productId: label.productId, qrId: label.id, sessionId, meta: via ? { via } : undefined });
  return { ok: true, path: `/products/${label.productSlug}?mode=store&qr=${code}`, sessionId, storeSlug: label.storeSlug };
}

