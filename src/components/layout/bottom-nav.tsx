"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useRef } from "react";
import { Heart, House, LayoutGrid, ScanLine, ShoppingBag } from "lucide-react";
import type { NavCategory } from "@/lib/catalog/types";
import { cartCount, useCart, useFavorites } from "@/lib/client/local-store";
import { cx } from "@/components/ui/cx";
import { CategorySheet } from "./category-sheet";

const itemClass = "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-medium";

function Badge({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1.5 left-[calc(50%+4px)] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-yellow px-1 text-[0.6875rem] font-bold text-ink tabular-nums">
      {value}
    </span>
  );
}

/**
 * Mobile bottom navigation (< lg): Accueil / Catégories / Scanner / Favoris / Panier. The current page is marked
 * once the URL is known; before that (fallback) the same links render unmarked.
 */
export function BottomNav({ categories }: { categories: NavCategory[] }) {
  return (
    <Suspense fallback={<BottomNavView categories={categories} pathname={null} />}>
      <CurrentBottomNav categories={categories} />
    </Suspense>
  );
}

function CurrentBottomNav({ categories }: { categories: NavCategory[] }) {
  return <BottomNavView categories={categories} pathname={usePathname()} />;
}

function BottomNavView({ categories, pathname }: { categories: NavCategory[]; pathname: string | null }) {
  const favorites = useFavorites();
  const cart = useCart();
  const sheetRef = useRef<HTMLDialogElement>(null);
  const active = (href: string) => (href === "/" ? pathname === "/" : !!pathname?.startsWith(href));

  return (
    <>
      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <ul className="mx-auto flex max-w-xl items-stretch">
          <li className="flex flex-1">
            <Link href="/" aria-current={active("/") ? "page" : undefined} className={cx(itemClass, active("/") ? "text-navy" : "text-muted")}>
              <House aria-hidden size={22} strokeWidth={active("/") ? 2.25 : 1.75} />
              Accueil
            </Link>
          </li>
          <li className="flex flex-1">
            <button
              type="button"
              onClick={() => sheetRef.current?.showModal()}
              aria-haspopup="dialog"
              className={cx(itemClass, "cursor-pointer", active("/categories") ? "text-navy" : "text-muted")}
            >
              <LayoutGrid aria-hidden size={22} strokeWidth={active("/categories") ? 2.25 : 1.75} />
              Catégories
            </button>
          </li>
          <li className="flex flex-1">
            <Link href="/scanner" aria-current={active("/scanner") ? "page" : undefined} className={cx(itemClass, "text-ink")}>
              <span className="flex size-9 items-center justify-center rounded-full bg-navy text-white">
                <ScanLine aria-hidden size={20} strokeWidth={2} />
              </span>
              Scanner
            </Link>
          </li>
          <li className="flex flex-1">
            <Link href="/favorites" aria-current={active("/favorites") ? "page" : undefined} className={cx(itemClass, active("/favorites") ? "text-navy" : "text-muted")}>
              <Heart aria-hidden size={22} strokeWidth={active("/favorites") ? 2.25 : 1.75} />
              <Badge value={favorites.length} />
              Favoris
            </Link>
          </li>
          <li className="flex flex-1">
            <Link href="/cart" aria-current={active("/cart") ? "page" : undefined} className={cx(itemClass, active("/cart") ? "text-navy" : "text-muted")}>
              <ShoppingBag aria-hidden size={22} strokeWidth={active("/cart") ? 2.25 : 1.75} />
              <Badge value={cartCount(cart)} />
              Panier
            </Link>
          </li>
        </ul>
      </nav>
      <CategorySheet ref={sheetRef} categories={categories} />
    </>
  );
}
