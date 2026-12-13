import { discountPercent, formatAmount } from "@/lib/money";
import { cx } from "./cx";

interface PriceProps {
  priceMinor: number;
  maxPriceMinor?: number;
  compareAtMinor?: number | null;
  size?: "card" | "page";
  className?: string;
}

/** The "étiquette": large amount, small DH, genuine discounts only (compare-at strictly higher). */
export function Price({ priceMinor, maxPriceMinor, compareAtMinor, size = "card", className }: PriceProps) {
  const discount = discountPercent(priceMinor, compareAtMinor);
  const fromPrice = maxPriceMinor !== undefined && maxPriceMinor > priceMinor;
  const big = size === "page";
  return (
    <div className={cx("flex flex-wrap items-baseline gap-x-2 gap-y-1", className)}>
      {fromPrice && <span className={cx("text-muted", big ? "text-base" : "text-sm")}>À partir de</span>}
      {/* dir="ltr" isolates each amount: in an Arabic (right-to-left) page, "8 990 DH" must not be reordered. */}
      <span dir="ltr" className={cx("type-price whitespace-nowrap", big ? "text-[2.25rem] leading-none" : "text-[1.25rem] leading-none")}>
        {formatAmount(priceMinor)}
        <span className={cx("ms-1 font-semibold", big ? "text-lg" : "text-sm")}>DH</span>
      </span>
      {discount !== null && compareAtMinor && (
        <>
          <span dir="ltr" className={cx("text-muted line-through tabular-nums", big ? "text-base" : "text-sm")}>
            <span className="sr-only">Prix avant réduction : </span>
            {formatAmount(compareAtMinor)} DH
          </span>
          <span dir="ltr" className="inline-flex items-center gap-1.5 rounded-(--radius-tag) bg-yellow px-1.5 py-0.5 text-[0.8125rem] font-bold text-ink">
            −{discount}&nbsp;%
          </span>
        </>
      )}
    </div>
  );
}
