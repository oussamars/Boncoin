"use client";
import Link from "next/link";
import { SlidersHorizontal, X } from "lucide-react";
import { useRef } from "react";
import { buttonClass } from "@/components/ui/button";
import { FilterPanel, type FilterPanelProps } from "./filter-panel";

/**
 * Mobile and tablet filters in a native <dialog> (focus trap, Escape, backdrop). Changes apply as they are made;
 * the footer shows the live result count and closes the sheet.
 */
export function FilterDrawer({ count, activeCount, clearHref, ...panel }: Omit<FilterPanelProps, "idPrefix"> & { count: number; activeCount: number; clearHref: string }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      {/* Only the trigger is hidden from lg: a dialog inside a hidden wrapper would stay modal but invisible after a rotation. */}
      <button type="button" onClick={() => ref.current?.showModal()} className={buttonClass("secondary", "md", "lg:hidden")} aria-haspopup="dialog">
        <SlidersHorizontal aria-hidden size={18} />
        Filtrer
        {activeCount > 0 && (
          <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-navy px-1.5 text-sm text-white">
            {activeCount}
            <span className="sr-only"> filtre{activeCount > 1 ? "s" : ""} actif{activeCount > 1 ? "s" : ""}</span>
          </span>
        )}
      </button>
      <dialog
        ref={ref}
        aria-labelledby="filter-drawer-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        className="m-0 mt-auto flex max-h-[90dvh] w-full max-w-none flex-col overscroll-contain rounded-t-(--radius-sheet) bg-paper p-0 text-ink shadow-pop backdrop:bg-ink/40 not-open:hidden open:animate-[sheet-in_200ms_var(--ease-out-soft)] md:me-0 md:ms-auto md:h-dvh md:max-h-none md:w-[26rem] md:rounded-none"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <h2 id="filter-drawer-title" className="type-h3">
            Filtres
          </h2>
          <button type="button" onClick={close} className="flex size-11 cursor-pointer items-center justify-center rounded-(--radius-control) hover:bg-sand">
            <X aria-hidden size={22} />
            <span className="sr-only">Fermer les filtres</span>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
          <FilterPanel idPrefix="drawer" {...panel} />
        </div>
        <div className="flex items-center gap-3 border-t border-line bg-paper px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]">
          {activeCount > 0 && (
            <Link href={clearHref} scroll={false} replace className={buttonClass("quiet", "md", "min-h-11")}>
              Tout effacer
            </Link>
          )}
          <button type="button" onClick={close} className={buttonClass("primary", "md", "ms-auto flex-1")}>
            {count === 0 ? "Aucun produit" : `Voir ${count > 1 ? `les ${count} produits` : "le produit"}`}
          </button>
        </div>
      </dialog>
    </>
  );
}
