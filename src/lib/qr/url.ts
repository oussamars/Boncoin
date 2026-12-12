import { qrPath } from "./code";

/** Absolute address printed in the QR code: the deployed site (NEXT_PUBLIC_SITE_URL), never a guessed domain. */
export function labelUrl(code: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  return `${base}${qrPath(code)}`;
}

/** Short form printed under the QR code, for typing by hand. */
export const shortLabelUrl = (code: string) => labelUrl(code).replace(/^https?:\/\//, "");
