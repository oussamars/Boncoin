"use client";
import { Check, GitCompareArrows } from "lucide-react";
import { useState } from "react";
import { cx } from "@/components/ui/cx";
import { MAX_COMPARE, toggleCompare, useCompare } from "@/lib/client/local-store";

/**
 * Adds a product to the comparison (stored on this device). "card": compact toggle under a product card;
 * "panel": full-width button on the product page. Refuses a fifth product with an explanation.
 */
export function CompareButton({ productId, title, variant = "card", className }: { productId: string; title: string; variant?: "card" | "panel"; className?: string }) {
  const ids = useCompare();
  const active = ids.includes(productId);
  const [refused, setRefused] = useState(false);
  // The refusal only stands while the list is still full.
  const full = refused && !active && ids.length >= MAX_COMPARE;
  return (
    <div className={cx("relative", className)}>
      <button
        type="button"
        aria-pressed={active}
        onClick={(e) => {
          e.preventDefault();
          setRefused(toggleCompare(productId) === "full");
        }}
        className={cx(
          "flex cursor-pointer items-center gap-2 font-medium transition-colors",
          variant === "panel"
            ? "min-h-12 w-full justify-center rounded-(--radius-control) border border-ink px-4 font-semibold hover:bg-sand"
            : "relative z-10 min-h-11 text-[0.875rem] text-ink hover:text-navy",
          active && variant === "panel" && "bg-sand",
        )}
      >
        {active ? (
          <Check aria-hidden size={18} className="text-success" />
        ) : (
          <GitCompareArrows aria-hidden size={18} />
        )}
        {variant === "panel" ? (active ? "Ajouté au comparateur" : "Comparer") : active ? "Comparé" : "Comparer"}
        <span className="sr-only"> : {title}</span>
      </button>
      <p role="status" className={cx("text-sm text-danger", full ? "mt-1" : "sr-only")}>
        {full ? `Vous comparez déjà ${MAX_COMPARE} produits : retirez-en un pour ajouter celui-ci.` : ""}
      </p>
    </div>
  );
}
