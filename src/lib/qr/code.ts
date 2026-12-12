/**
 * Printed QR codes: 6 characters from Crockford's base32 (no I, L, O, U), e.g. K7M2QX. Short enough to type,
 * unrelated to the slug or SKU (a renamed product keeps its labels). Pure: safe for the client scanner.
 */
export const QR_ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export const QR_CODE_LENGTH = 6;
const CODE = new RegExp(`^[${QR_ALPHABET}]{${QR_CODE_LENGTH}}$`);

/** Typed or scanned code → canonical code, or null. Forgives case, spaces, dashes and O/I/L look-alikes. */
export function normalizeQrCode(input: string): string | null {
  const s = input
    .trim()
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1");
  return CODE.test(s) ? s : null;
}

/** Path the label points to (relative: the host is the deployed site's). */
export const qrPath = (code: string) => `/q/${code}`;

/**
 * Reads a scanned QR: a label URL (any host, path /q/CODE) or a bare code. Only the code is kept: the scanner
 * then opens this site's own /q/CODE, never the scanned address (no open redirect).
 */
export function codeFromScan(raw: string): string | null {
  const text = raw.trim();
  try {
    const url = new URL(text);
    const m = url.pathname.match(/^\/q\/([^/]+)\/?$/);
    return m ? normalizeQrCode(decodeURIComponent(m[1])) : null;
  } catch {
    return normalizeQrCode(text);
  }
}
