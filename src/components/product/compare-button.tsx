"use client";
import { Check, GitCompareArrows } from "lucide-react";
import { useState } from "react";
import { cx } from "@/components/ui/cx";
import { MAX_COMPARE, toggleCompare, useCompare } from "@/lib/client/local-store";

/**
 * Adds a product to the comparison (stored on this device). "card": compact toggle under a product card;
 * "icon": round button on a card photo (its refusal note sits over the photo); "panel": full-width button on the
 * product page. Refuses a fifth product with an explanation.
 */
export function CompareButton({ productId, title, variant = "card", className }: { productId: string; title: string; variant?: "card" | "icon" | "panel"; className?: string }) {
  const ids = useCompare();
  const active = ids.includes(productId);
  const [refused, setRefused] = useState(false);
  // The refusal only stands while the list is still full.
  const full = refused && !active && ids.length >= MAX_COMPARE;
  if (variant === "icon")
    return (
      // `contents`: the button and its note are placed against the card photo, not against a wrapper.
      <div className="contents">
        <button
          type="button"
          aria-pressed={active}
          onClick={(e) => {
            e.preventDefault();
            setRefused(toggleCompare(productId) === "full");
          }}
          className={cx("group/cmp absolute z-10 flex size-11 cursor-pointer items-center justify-center", className)}
        >
          <span
            aria-hidden
            className={cx(
              "flex size-9 items-center justify-center rounded-full shadow-pop transition-colors",
              active ? "bg-navy text-white" : "bg-paper/90 text-ink group-hover/cmp:bg-paper",
            )}
          >
            {active ? <Check size={18} /> : <GitCompareArrows size={18} />}
          </span>
          <span className="sr-only">
            {active ? "Comparé" : "Comparer"} : {title}
          </span>
        </button>
        <p role="status" className={cx("text-sm", full ? "absolute inset-x-2 bottom-2 z-10 rounded-(--radius-control) bg-paper/95 p-2 text-danger shadow-pop" : "sr-only")}>
          {full ? `Vous comparez déjà ${MAX_COMPARE} produits : retirez-en un pour ajouter celui-ci.` : ""}
        </p>
      </div>
    );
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
