import { qrPath } from "./code";

/** Absolute address printed in the QR code: the deployed site (NEXT_PUBLIC_SITE_URL), never a guessed domain. */
export function labelUrl(code: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${qrPath(code)}`;
}

/** Short form printed under the QR code, for typing by hand. */
export const shortLabelUrl = (code: string) => labelUrl(code).replace(/^https?:\/\//, "");

/**
 * Why printed labels would be wrong, or null when the address is fine: in a production build the labels must point to the
 * public site, never to a local address (NEXT_PUBLIC_SITE_URL is fixed at build time).
 */
export function labelAddressProblem(): string | null {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV !== "production") return null;
  if (!raw) return "NEXT_PUBLIC_SITE_URL n'est pas défini : les étiquettes pointeraient vers http://localhost:3000.";
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    return `NEXT_PUBLIC_SITE_URL n'est pas une adresse valide (${raw}).`;
  }
  // URL keeps IPv6 brackets ("[::1]").
  const bare = host.replace(/^\[|\]$/g, "");
  if (bare === "localhost" || bare === "0.0.0.0" || bare === "::1" || bare.startsWith("127.") || bare.endsWith(".local"))
    return `Les étiquettes pointent vers ${raw}, une adresse locale : un téléphone ne pourra pas l'ouvrir.`;
  return null;
}

