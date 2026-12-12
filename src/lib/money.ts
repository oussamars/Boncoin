/** Money helpers. Amounts are integer minor units (centimes). Currency is MAD, displayed as "DH". */

const amountFormatter = new Intl.NumberFormat("fr-MA", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** Format centimes as a French-Moroccan amount without currency, e.g. 499000 -> "4 990". */
export function formatAmount(minor: number): string {
  if (!Number.isInteger(minor)) throw new TypeError("Money amounts must be integer minor units");
  // Normalise thousands separators to a no-break space (the narrow variant renders too thin in Bricolage).
  return amountFormatter.format(minor / 100).replace(/[\s\u00a0\u202f.]/g, "\u00a0");
}

/** Format centimes with currency, e.g. 499000 -> "4 990 DH". */
export function formatPrice(minor: number): string {
  return `${formatAmount(minor)} DH`;
}

/** Whole-dirham amount to centimes. */
export function dh(amount: number): number {
  if (!Number.isFinite(amount)) throw new TypeError("Invalid amount");
  return Math.round(amount * 100);
}

/** Discount percentage, rounded down, or null when there is no genuine discount. */
export function discountPercent(priceMinor: number, compareAtMinor: number | null | undefined): number | null {
  if (!compareAtMinor || compareAtMinor <= priceMinor) return null;
  return Math.floor(((compareAtMinor - priceMinor) / compareAtMinor) * 100);
}

/**
 * An amount typed in the admin → centimes, without floats. Accepted: "8990", "8 990", "8.990" (fr-MA thousands
 * dot), "8990,50", "8990.5", optional "DH". A dot or comma followed by 3 digits is a thousands separator only in
 * the dotted form ("8.990"); "1,250" is ambiguous and refused. Null when not a positive amount up to 10 million DH.
 */
export function parseAmountToMinor(input: string): number | null {
  const s = input.replace(/[\s\u00a0\u202f]/g, "").replace(/(dh|mad|dirhams?)$/i, "");
  let whole: string, frac = "";
  const grouped = /^(\d{1,3}(?:\.\d{3})+)(?:,(\d{1,2}))?$/.exec(s);
  const plain = /^(\d{1,8})(?:[.,](\d{1,2}))?$/.exec(s);
  if (grouped) [whole, frac] = [grouped[1].replace(/\./g, ""), grouped[2] ?? ""];
  else if (plain) [whole, frac] = [plain[1], plain[2] ?? ""];
  else return null;
  if (whole.length > 8) return null;
  const minor = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
  return minor > 0 && minor <= 1_000_000_000 ? minor : null;
}
