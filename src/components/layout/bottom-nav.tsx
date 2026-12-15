"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { Heart, House, LayoutGrid, ScanLine, ShoppingBag } from "lucide-react";
import type { NavCategory } from "@/lib/catalog/types";
import { cartCount, useCart, useFavorites } from "@/lib/client/local-store";
import { cx } from "@/components/ui/cx";
import { CategorySheet } from "./category-sheet";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary().chrome.bottomNav;

const itemClass = "relative flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[0.75rem] font-medium";

function Badge({ value }: { value: number }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1.5 start-[calc(50%+4px)] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-navy px-1 text-[0.6875rem] font-bold text-white tabular-nums ring-2 ring-paper">
      {value}
    </span>
  );
}

/** Native command attributes (not yet in React's types; React passes lowercase attributes through). */
const SHOW_SHEET = { commandfor: "category-sheet", command: "show-modal" } as Record<string, string>;

/**
 * Mobile bottom navigation (< lg): Accueil / Catégories / Scanner / Favoris / Panier. The current page is marked
 * once the URL is known; before that (fallback) the same links render unmarked.
 * The category sheet sits outside the Suspense boundary: when the fallback bar is swapped for the current one,
 * an already open sheet must not be destroyed with it.
 */
export function BottomNav({ categories }: { categories: NavCategory[] }) {
  return (
    <>
      <Suspense fallback={<BottomNavView pathname={null} />}>
        <CurrentBottomNav />
      </Suspense>
      <CategorySheet categories={categories} />
    </>
  );
}

function CurrentBottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** Fallback for browsers without Invoker Commands (the native attributes open the sheet elsewhere). */
function openSheet() {
  const sheet = document.getElementById("category-sheet");
  if (sheet instanceof HTMLDialogElement && !sheet.open) sheet.showModal();
}

function BottomNavView({ pathname }: { pathname: string | null }) {
  const favorites = useFavorites();
  const cart = useCart();
  const active = (href: string) => (href === "/" ? pathname === "/" : !!pathname?.startsWith(href));

  return (
    <>
      <nav
        aria-label={t.label}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm lg:hidden"
      >
        <ul className="mx-auto flex max-w-xl items-stretch">
          <li className="flex flex-1">
            <Link href="/" aria-current={active("/") ? "page" : undefined} className={cx(itemClass, active("/") ? "text-navy" : "text-muted")}>
              <House aria-hidden size={22} strokeWidth={active("/") ? 2.25 : 1.75} />
              {t.home}
            </Link>
          </li>
          <li className="flex flex-1">
            <button
              type="button"
              // Opens natively before hydration (Invoker Commands); onClick covers browsers without them.
              {...SHOW_SHEET}
              onClick={openSheet}
              aria-haspopup="dialog"
              className={cx(itemClass, "cursor-pointer", active("/categories") ? "text-navy" : "text-muted")}
            >
              <LayoutGrid aria-hidden size={22} strokeWidth={active("/categories") ? 2.25 : 1.75} />
              {t.categories}
            </button>
          </li>
          <li className="flex flex-1">
            <Link href="/scanner" aria-current={active("/scanner") ? "page" : undefined} className={cx(itemClass, "text-ink")}>
              <span className="flex size-9 items-center justify-center rounded-full bg-navy text-white">
                <ScanLine aria-hidden size={20} strokeWidth={2} />
              </span>
              {t.scanner}
            </Link>
          </li>
          <li className="flex flex-1">
            <Link href="/favorites" aria-current={active("/favorites") ? "page" : undefined} className={cx(itemClass, active("/favorites") ? "text-navy" : "text-muted")}>
              <Heart aria-hidden size={22} strokeWidth={active("/favorites") ? 2.25 : 1.75} />
              <Badge value={favorites.length} />
              {t.favorites}
            </Link>
          </li>
          <li className="flex flex-1">
            <Link href="/cart" aria-current={active("/cart") ? "page" : undefined} className={cx(itemClass, active("/cart") ? "text-navy" : "text-muted")}>
              <ShoppingBag aria-hidden size={22} strokeWidth={active("/cart") ? 2.25 : 1.75} />
              <Badge value={cartCount(cart)} />
              {t.cart}
            </Link>
          </li>
        </ul>
      </nav>
    </>
  );
}
