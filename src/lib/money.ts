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
