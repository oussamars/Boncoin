import { CircleCheck, CircleX, TriangleAlert } from "lucide-react";
import type { StockInfo } from "@/lib/catalog/types";
import { cx } from "./cx";

/** Stock status: icon + text (never colour alone). Quantities are demo values. */
export function StockLine({ stock, className, verbose = false }: { stock: StockInfo; className?: string; verbose?: boolean }) {
  const common = "inline-flex items-center gap-1.5 text-sm font-medium";
  if (stock.status === "out")
    return (
      <p className={cx(common, "text-danger", className)}>
        <CircleX aria-hidden size={16} strokeWidth={2.25} /> Épuisé
      </p>
    );
  if (stock.status === "low")
    return (
      <p className={cx(common, "text-warning", className)}>
        <TriangleAlert aria-hidden size={16} strokeWidth={2.25} /> Plus que {stock.quantity} en stock
      </p>
    );
  return (
    <p className={cx(common, "text-success", className)}>
      <CircleCheck aria-hidden size={16} strokeWidth={2.25} /> En stock{verbose ? ` (${stock.quantity} disponibles)` : ""}
    </p>
  );
}
