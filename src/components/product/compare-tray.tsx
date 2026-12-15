"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompareArrows, X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { setCompare, useCompare } from "@/lib/client/local-store";

/** Floating reminder of the products being compared, with the way to the comparison. Hidden on /compare. */
export function CompareTray() {
  const ids = useCompare();
  const pathname = usePathname();
  if (!ids.length || pathname === "/compare") return null;
  return (
    <>
      {/* Keeps the end of the page reachable above the tray. */}
      <div aria-hidden className="h-20" />
      <aside
        aria-label="Comparateur"
        className="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 max-lg:[html[data-buybar]_&]:bottom-[calc(8.75rem+env(safe-area-inset-bottom))] flex items-center gap-3 rounded-(--radius-frame) border border-line bg-white py-2 pe-2 ps-4 shadow-pop lg:inset-x-auto lg:end-6 lg:bottom-6 lg:min-w-[22rem]"
      >
        <GitCompareArrows aria-hidden size={20} className="shrink-0 text-navy" />
        <p className="flex-1 text-[0.9375rem] font-medium">
          {ids.length} produit{ids.length > 1 ? "s" : ""} à comparer
        </p>
        {ids.length >= 2 ? (
          <Link href={`/compare?ids=${ids.join(",")}`} className={buttonClass("primary", "md")}>
            Comparer
          </Link>
        ) : (
          <span className="text-sm text-muted">Ajoutez-en un autre</span>
        )}
        <button
          type="button"
          onClick={() => setCompare([])}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-(--radius-control) hover:bg-sand"
        >
          <X aria-hidden size={20} />
          <span className="sr-only">Vider le comparateur</span>
        </button>
      </aside>
    </>
  );
}
