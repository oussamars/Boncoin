"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Minus, Plus, Trash2, TriangleAlert } from "lucide-react";
import type { CartLineData } from "@/lib/catalog/types";
import { MAX_QTY, setCartQuantity, useCart } from "@/lib/client/local-store";
import { cx } from "@/components/ui/cx";
import { formatPrice } from "@/lib/money";
import { buttonClass } from "@/components/ui/button";

interface Quote {
  lines: (CartLineData & { quantity: number; requestedQuantity: number; lineTotalMinor: number; issue: "out" | "reduced" | null })[];
  removed: string[];
  subtotalMinor: number;
}

export function CartView() {
  const cart = useCart();
  // Each quote and error is tagged with the cart it was computed for, so an outdated one is never shown as current.
  const [result, setResult] = useState<{ key: string; quote: Quote } | null>(null);
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const key = JSON.stringify(cart);

  useEffect(() => {
    if (!cart.length) return;
    const controller = new AbortController();
    fetch("/api/cart", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lines: cart }), signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((q: Quote) => {
        setResult({ key, quote: q });
        // Drop variants that no longer exist.
        q.removed.forEach((id) => setCartQuantity(id, 0));
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") setErrorKey(key);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!cart.length)
    return (
      <div className="mt-8 rounded-(--radius-frame) bg-sand px-6 py-14 text-center">
        <p className="type-h3">Votre panier est vide</p>
        <p className="mx-auto mt-2 max-w-md text-muted">Ajoutez des produits depuis leur fiche : le panier reste sur cet appareil.</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>Parcourir le catalogue</Link>
      </div>
    );
  if (errorKey === key)
    return (
      <p role="alert" className="mt-8 rounded-(--radius-control) border border-danger px-4 py-3 text-danger">
        Impossible de calculer votre panier. Vérifiez votre connexion, puis rechargez la page.
      </p>
    );
  if (!result)
    return (
      <div aria-busy className="mt-8 space-y-4">
        {cart.map((l) => (
          <div key={l.variantId} aria-hidden className="h-28 animate-pulse rounded-(--radius-frame) bg-sand motion-reduce:animate-none" />
        ))}
        <span className="sr-only">Calcul du panier…</span>
      </div>
    );

  const { quote } = result;
  const stale = result.key !== key;
  // Quantities come from the live cart (never from an outdated quote); removed lines disappear at once.
  const qty = new Map(cart.map((l) => [l.variantId, l.quantity]));
  const lines = quote.lines.filter((l) => qty.has(l.variantId));
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  return (
    <div className="mt-8 grid gap-10 lg:grid-cols-12">
      <ul className="divide-y divide-line border-y border-line lg:col-span-8">
        {lines.map((l) => {
          const requested = qty.get(l.variantId) ?? l.requestedQuantity;
          return (
          <li key={l.variantId} className="flex gap-4 py-5">
            <Link href={`/products/${l.product.slug}`} tabIndex={-1} aria-hidden className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-(--radius-frame) bg-sand sm:w-28">
              {l.product.image && <Image src={l.product.image.url} alt={l.product.image.alt} fill sizes="112px" className="object-cover" />}
            </Link>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link href={`/products/${l.product.slug}`} className="font-semibold leading-snug hover:underline underline-offset-4">{l.product.title}</Link>
              {l.variantTitle !== "Standard" && <p className="text-sm text-muted">{l.variantTitle}</p>}
              <p className="text-sm text-muted tabular-nums">{formatPrice(l.unitPriceMinor)} l&apos;unité</p>
              {l.issue && (
                <p className="flex items-center gap-1.5 text-sm font-medium text-warning">
                  <TriangleAlert aria-hidden size={16} />
                  {l.issue === "out" ? "Épuisé : retirez-le pour continuer." : `Quantité ajustée au stock disponible (${l.quantity}).`}
                </p>
              )}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex items-center rounded-(--radius-control) border border-line bg-white" role="group" aria-label={`Quantité pour ${l.product.title}`}>
                  <button type="button" disabled={requested <= 1} onClick={() => setCartQuantity(l.variantId, requested - 1)} className="flex size-11 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:text-muted/50">
                    <Minus aria-hidden size={16} /><span className="sr-only">Diminuer</span>
                  </button>
                  <output className="w-7 text-center font-semibold tabular-nums">{requested}</output>
                  <button type="button" disabled={requested >= Math.min(MAX_QTY, l.stock.quantity)} onClick={() => setCartQuantity(l.variantId, requested + 1)} className="flex size-11 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:text-muted/50">
                    <Plus aria-hidden size={16} /><span className="sr-only">Augmenter</span>
                  </button>
                </div>
                <button type="button" onClick={() => setCartQuantity(l.variantId, 0)} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
                  <Trash2 aria-hidden size={16} /> Retirer
                </button>
                <p className={cx("type-price ml-auto text-lg transition-opacity", stale && "opacity-50")}>{formatPrice(l.lineTotalMinor)}</p>
              </div>
            </div>
          </li>
          );
        })}
      </ul>
      <aside aria-labelledby="summary" className="lg:col-span-4">
        <div aria-busy={stale} className="rounded-(--radius-frame) bg-sand p-5 lg:sticky lg:top-36">
          <h2 id="summary" className="type-h3">Récapitulatif</h2>
          <p aria-live="polite" className="mt-1 min-h-5 text-sm text-muted">{stale ? "Mise à jour des prix…" : ""}</p>
          <dl className={cx("mt-3 space-y-2 text-[0.9375rem] transition-opacity", stale && "opacity-50")}>
            <div className="flex justify-between"><dt>Articles ({count})</dt><dd className="tabular-nums">{formatPrice(quote.subtotalMinor)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Livraison</dt><dd>À confirmer</dd></div>
            <div className="flex justify-between border-t border-sand-deep pt-3 text-lg font-bold"><dt>Total</dt><dd className="type-price">{formatPrice(quote.subtotalMinor)}</dd></div>
          </dl>
          <button type="button" disabled aria-describedby="checkout-note" className={buttonClass("primary", "lg", "mt-5 w-full")}>
            Passer commande
          </button>
          <p id="checkout-note" className="mt-3 text-sm text-muted">
            La commande de démonstration (sans paiement réel) arrive à la prochaine étape du projet. Prix et stock sont recalculés par le serveur.
          </p>
        </div>
      </aside>
    </div>
  );
}
