import { createHash } from "node:crypto";
import { QR_ALPHABET, QR_CODE_LENGTH } from "./code";

/**
 * Deterministic demo code for a label (same code after every reseed, so printed demo labels keep working).
 * Real codes created later in the admin are random.
 */
export function demoQrCode(sku: string, label = "") {
  const bytes = createHash("sha256").update(`boncoin-demo-qr:v1:${sku}:${label}`).digest();
  let code = "";
  for (let i = 0; i < QR_CODE_LENGTH; i++) code += QR_ALPHABET[bytes[i] % 32];
  return code;
}

/** A retired label kept in the demo to show the "étiquette désactivée" fallback. */
export const RETIRED_DEMO_LABEL = { sku: "BC-0034", label: "ancienne-etiquette" } as const;
