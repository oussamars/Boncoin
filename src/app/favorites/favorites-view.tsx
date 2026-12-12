"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { ProductCardData } from "@/lib/catalog/types";
import { pruneFavorites, useFavorites } from "@/lib/client/local-store";
import { ProductGrid } from "@/components/product/product-grid";
import { buttonClass } from "@/components/ui/button";
import { RequestErrorNotice } from "@/components/ui/request-error";
import { fetchJson, isAbort, requestErrorMessage } from "@/lib/client/fetch-json";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ready"; products: ProductCardData[] };

export function FavoritesView() {
  const ids = useFavorites();
  const [state, setState] = useState<State>({ status: "loading" });
  const key = ids.join(",");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetchJson<{ products: ProductCardData[] }>(`/api/products?ids=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then((data) => {
        setState({ status: "ready", products: data.products });
        pruneFavorites(new Set(data.products.map((p) => p.id)));
      })
      .catch((err) => {
        if (!isAbort(err)) setState({ status: "error", message: requestErrorMessage(err, "charger vos favoris") });
      });
    return () => controller.abort();
  }, [key, attempt]);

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
      <RequestErrorNotice
        message={state.message}
        onRetry={() => {
          setState({ status: "loading" });
          setAttempt((n) => n + 1);
        }}
      />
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
      <div className="mt-8">
        <ProductGrid products={visible} label="Produits enregistrés" />
      </div>
    </>
  );
}
