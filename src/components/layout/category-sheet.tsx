"use client";
import Link from "next/link";
import { ChevronDown, X } from "lucide-react";
import type { NavCategory } from "@/lib/catalog/types";

/** Closes natively before hydration (Invoker Commands, not yet in React's types). */
const CLOSE = { commandfor: "category-sheet", command: "close" } as Record<string, string>;

/** Native <dialog>: focus trap, Escape and backdrop come for free. Categories as an accordion. */
export function CategorySheet({ categories }: { categories: NavCategory[] }) {
  const close = (e: React.MouseEvent) => (e.currentTarget.closest("dialog") as HTMLDialogElement | null)?.close();
  return (
    <dialog
      id="category-sheet"
      aria-labelledby="category-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="m-0 mt-auto max-h-[85dvh] w-full overscroll-contain max-w-none rounded-t-(--radius-sheet) bg-paper p-0 text-ink shadow-pop backdrop:bg-ink/40 open:animate-[sheet-in_200ms_var(--ease-out-soft)]"
    >
      <div className="sticky top-0 flex items-center justify-between border-b border-line bg-paper px-4 py-3">
        <h2 id="category-sheet-title" className="type-h3">
          Catégories
        </h2>
        <button type="button" {...CLOSE} onClick={close} className="flex size-11 cursor-pointer items-center justify-center rounded-(--radius-control) hover:bg-sand">
          <X aria-hidden size={22} />
          <span className="sr-only">Fermer</span>
        </button>
      </div>
      <ul className="divide-y divide-line px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
        {categories.map((c) => (
          <li key={c.slug}>
            <details className="group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-[1.0625rem] font-semibold [&::-webkit-details-marker]:hidden">
                <span>
                  {c.name}
                  {c.isPro && <span className="ms-2 text-sm font-normal text-muted">particuliers et pros</span>}
                </span>
                <ChevronDown aria-hidden size={20} className="text-muted transition-transform group-open:rotate-180" />
              </summary>
              <ul className="pb-3">
                <li>
                  <Link href={`/categories/${c.slug}`} onClick={close} className="flex min-h-11 items-center font-medium text-navy underline-offset-4 hover:underline">
                    Tout le rayon {c.name.toLowerCase()} ({c.productCount})
                  </Link>
                </li>
                {c.children.map((ch) => (
                  <li key={ch.slug}>
                    <Link href={`/categories/${ch.slug}`} onClick={close} className="flex min-h-11 items-center text-ink underline-offset-4 hover:underline">
                      {ch.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
        <li>
          <Link href="/pieces" onClick={close} className="flex min-h-14 items-center text-[1.0625rem] font-semibold">
            Par pièce et par projet
          </Link>
        </li>
        <li>
          <Link href="/nouveautes" onClick={close} className="flex min-h-14 items-center text-[1.0625rem] font-semibold">
            Nouveautés
          </Link>
        </li>
        <li>
          <Link href="/promotions" onClick={close} className="flex min-h-14 items-center text-[1.0625rem] font-semibold">
            Promotions
          </Link>
        </li>
      </ul>
    </dialog>
  );
}
