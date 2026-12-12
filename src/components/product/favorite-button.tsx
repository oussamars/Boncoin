"use client";
import { Heart } from "lucide-react";
import { toggleFavorite, useFavorites } from "@/lib/client/local-store";
import { cx } from "@/components/ui/cx";

export function FavoriteButton({ productId, title, className, withLabel = false }: { productId: string; title: string; className?: string; withLabel?: boolean }) {
  const favorites = useFavorites();
  const active = favorites.includes(productId);
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={(e) => {
        e.preventDefault();
        toggleFavorite(productId);
      }}
      className={cx(
        "flex cursor-pointer items-center justify-center gap-2 transition-colors",
        withLabel
          ? "min-h-12 rounded-(--radius-control) border border-ink px-4 font-semibold hover:bg-sand"
          : "size-11 rounded-full bg-paper/90 text-ink hover:bg-white",
        className,
      )}
    >
      <Heart
        aria-hidden
        size={withLabel ? 20 : 20}
        strokeWidth={2}
        className={cx(active && "fill-danger text-danger animate-[pop_180ms_ease-out]")}
      />
      {withLabel ? (
        <span>{active ? "Enregistré" : "Enregistrer"}</span>
      ) : (
        <span className="sr-only">{active ? `Retirer ${title} des favoris` : `Ajouter ${title} aux favoris`}</span>
      )}
    </button>
  );
}
