"use client";
import Link from "next/link";
import { Heart, MapPin, ShoppingBag } from "lucide-react";
import { cartCount, useCart, useFavorites } from "@/lib/client/local-store";
import { getDictionary } from "@/lib/i18n";

function Count({ value, label }: { value: number; label: string }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1 -end-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-navy px-1 text-[0.75rem] font-bold text-white tabular-nums ring-2 ring-paper">
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

const item = "relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-(--radius-control) px-2 text-[0.8125rem] font-medium text-ink hover:bg-sand";

const t = getDictionary().chrome.actions;

export function HeaderActions() {
  const favorites = useFavorites();
  const cart = useCart();
  return (
    <nav aria-label={t.label} className="flex items-center gap-1">
      <Link href="/store" className={`${item} max-lg:hidden`}>
        <MapPin aria-hidden size={22} strokeWidth={1.75} />
        {t.store}
      </Link>
      <Link href="/favorites" className={`${item} max-lg:hidden`}>
        <span className="relative">
          <Heart aria-hidden size={22} strokeWidth={1.75} />
          <Count value={favorites.length} label={t.favoritesCount} />
        </span>
        {t.favorites}
      </Link>
      <Link href="/cart" className={item}>
        <span className="relative">
          <ShoppingBag aria-hidden size={22} strokeWidth={1.75} />
          <Count value={cartCount(cart)} label={t.cartCount} />
        </span>
        <span className="max-lg:sr-only">{t.cart}</span>
      </Link>
    </nav>
  );
}
