"use client";
import Link from "next/link";
import { Heart, MapPin, ShoppingBag } from "lucide-react";
import { cartCount, useCart, useFavorites } from "@/lib/client/local-store";

function Count({ value, label }: { value: number; label: string }) {
  if (!value) return null;
  return (
    <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-yellow px-1 text-[0.75rem] font-bold text-ink tabular-nums">
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  );
}

const item = "relative flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-(--radius-control) px-2 text-[0.8125rem] font-medium text-ink hover:bg-sand";

export function HeaderActions() {
  const favorites = useFavorites();
  const cart = useCart();
  return (
    <nav aria-label="Compte et panier" className="flex items-center gap-1">
      <Link href="/store" className={`${item} max-lg:hidden`}>
        <MapPin aria-hidden size={22} strokeWidth={1.75} />
        Magasin
      </Link>
      <Link href="/favorites" className={`${item} max-lg:hidden`}>
        <span className="relative">
          <Heart aria-hidden size={22} strokeWidth={1.75} />
          <Count value={favorites.length} label="favoris" />
        </span>
        Favoris
      </Link>
      <Link href="/cart" className={item}>
        <span className="relative">
          <ShoppingBag aria-hidden size={22} strokeWidth={1.75} />
          <Count value={cartCount(cart)} label="articles" />
        </span>
        <span className="max-lg:sr-only">Panier</span>
      </Link>
    </nav>
  );
}
