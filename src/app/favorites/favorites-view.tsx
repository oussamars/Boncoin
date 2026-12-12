"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/catalog/types";
import { pruneFavorites, useFavorites } from "@/lib/client/local-store";
import { ProductCard } from "@/components/product/product-card";
import { buttonClass } from "@/components/ui/button";

type State = { status: "loading" } | { status: "error" } | { status: "ready"; products: ProductCardData[] };

export function FavoritesView() {
  const ids = useFavorites();
  const [state, setState] = useState<State>({ status: "loading" });
  const key = ids.join(",");

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetch(`/api/products?ids=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((data: { products: ProductCardData[] }) => {
        setState({ status: "ready", products: data.products });
        pruneFavorites(new Set(data.products.map((p) => p.id)));
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") setState({ status: "error" });
      });
    return () => controller.abort();
  }, [key]);

  if (!ids.length)
    return (
      <div className="mt-8 rounded-(--radius-frame) bg-sand px-6 py-14 text-center">
        <p className="type-h3">Aucun favori pour l&apos;instant</p>
        <p className="mx-auto mt-2 max-w-md text-muted">Touchez le cœur d&apos;un produit pour le retrouver ici, en ligne comme en magasin. Vos favoris restent sur cet appareil, sans compte.</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>Parcourir le catalogue</Link>
      </div>
    );
  if (state.status === "error")
    return (
      <p role="alert" className="mt-8 rounded-(--radius-control) border border-danger px-4 py-3 text-danger">
        Impossible de charger vos favoris. Vérifiez votre connexion, puis rechargez la page.
      </p>
    );
  if (state.status === "loading")
    return (
      <div aria-busy className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4">
        {ids.slice(0, 8).map((id) => (
          <div key={id} aria-hidden className="aspect-[4/5] animate-pulse rounded-(--radius-frame) bg-sand motion-reduce:animate-none" />
        ))}
        <span className="sr-only">Chargement de vos favoris…</span>
      </div>
    );
  // Hide favorites removed since the request (toggled off on this page).
  const visible = state.products.filter((p) => ids.includes(p.id));
  return (
    <>
      <p className="mt-2 text-muted" aria-live="polite">{visible.length} produit{visible.length > 1 ? "s" : ""} enregistré{visible.length > 1 ? "s" : ""} sur cet appareil.</p>
      <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6">
        {visible.map((p) => (
          <li key={p.id} className="flex">
            <ProductCard product={p} />
          </li>
        ))}
      </ul>
    </>
  );
}
