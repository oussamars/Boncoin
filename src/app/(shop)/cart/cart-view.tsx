"use client";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Minus, Plus, Trash2, TriangleAlert, X } from "lucide-react";
import { MAX_QTY, restoreCartLine, setCartQuantity, type CartLine } from "@/lib/client/local-store";
import { useCartQuote } from "@/lib/client/use-cart-quote";
import { StickyActionBar, useOutOfView } from "@/components/ui/sticky-action-bar";
import { cx } from "@/components/ui/cx";
import { formatPrice } from "@/lib/money";
import { buttonClass } from "@/components/ui/button";
import { RequestErrorNotice } from "@/components/ui/request-error";

interface Removed {
  line: CartLine;
  index: number;
  title: string;
}

/** Cart page body. Removing a line is undoable: the notice stays until undone or dismissed. */
export function CartView() {
  const [removed, setRemoved] = useState<Removed | null>(null);
  return (
    <>
      <div aria-live="polite" className="empty:hidden mt-6">
        {removed && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-(--radius-control) border border-line bg-white px-4 py-2 text-[0.9375rem]">
            <p className="min-w-0 flex-1">« {removed.title} » retiré du panier.</p>
            <button
              type="button"
              onClick={() => {
                restoreCartLine(removed.line, removed.index);
                setRemoved(null);
              }}
              className="min-h-11 cursor-pointer font-semibold text-navy underline underline-offset-4 hover:text-navy-deep"
            >
              Annuler
            </button>
            <button type="button" onClick={() => setRemoved(null)} className="flex size-11 cursor-pointer items-center justify-center text-muted hover:text-ink">
              <X aria-hidden size={18} />
              <span className="sr-only">Fermer le message</span>
            </button>
          </div>
        )}
      </div>
      <CartContent onRemove={setRemoved} />
    </>
  );
}

function CartContent({ onRemove }: { onRemove: (r: Removed) => void }) {
  const { cart, result, stale, error, requote } = useCartQuote();

  if (!cart.length)
    return (
      <div className="mt-8 rounded-(--radius-frame) bg-sand px-6 py-14 text-center">
        <p className="type-h3">Votre panier est vide</p>
        <p className="mx-auto mt-2 max-w-md text-muted">Ajoutez des produits depuis leur fiche : le panier reste sur cet appareil.</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>Parcourir le catalogue</Link>
      </div>
    );
  if (error) return <RequestErrorNotice message={error} onRetry={requote} />;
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
                  {l.issue === "out" ? "Épuisé : retirez-le pour continuer." : `Quantité ajustée au stock disponible (${l.quantity}).`}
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
                <button
                  type="button"
                  onClick={() => {
                    const index = cart.findIndex((c) => c.variantId === l.variantId);
                    onRemove({ line: { variantId: l.variantId, quantity: requested }, index, title: l.product.title });
                    setCartQuantity(l.variantId, 0);
                  }} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
                  <Trash2 aria-hidden size={16} /> Retirer
                </button>
                <p className={cx("type-price ms-auto text-lg transition-opacity", stale && "opacity-50")}>{formatPrice(l.lineTotalMinor)}</p>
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
          <CheckoutAction blocked={lines.some((l) => l.issue)} totalMinor={quote.subtotalMinor} count={count} stale={stale} />
          <p className="mt-3 text-sm text-muted">Commande de démonstration, sans paiement. Prix et stock sont recalculés par le serveur.</p>
        </div>
      </aside>
    </div>
  );
}

/** "Passer commande", and on phones the same action fixed above the bottom bar while the summary is off screen. */
function CheckoutAction({ blocked, totalMinor, count, stale }: { blocked: boolean; totalMinor: number; count: number; stale: boolean }) {
  const [action, actionOut] = useOutOfView<HTMLDivElement>();
  return (
    <>
      <div ref={action}>
        {blocked ? (
          <>
            <button type="button" disabled aria-describedby="checkout-note" className={buttonClass("primary", "lg", "mt-5 w-full")}>
              Passer commande
            </button>
            <p id="checkout-note" className="mt-3 text-sm text-warning">Ajustez les articles signalés pour continuer.</p>
          </>
        ) : (
          <Link href="/checkout" className={buttonClass("primary", "lg", "mt-5 w-full")}>
            Passer commande
          </Link>
        )}
      </div>
      <StickyActionBar show={actionOut} label="Commander">
        <div className={cx("min-w-0 flex-1 transition-opacity", stale && "opacity-50")}>
          <p className="text-sm text-muted">
            Total · {count} article{count > 1 ? "s" : ""}
          </p>
          <p className="type-price text-lg leading-tight" dir="ltr">
            {formatPrice(totalMinor)}
          </p>
        </div>
        {blocked ? (
          <span className="shrink-0 text-end text-sm text-warning">Articles à ajuster</span>
        ) : (
          <Link href="/checkout" className={buttonClass("primary", "md", "shrink-0")}>
            Passer commande
          </Link>
        )}
      </StickyActionBar>
    </>
  );
}
