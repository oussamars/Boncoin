"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { Check, Minus, Plus } from "lucide-react";
import type { VariantData } from "@/lib/catalog/types";
import { addToCart, MAX_QTY } from "@/lib/client/local-store";
import { track } from "@/lib/client/track";
import { buttonClass } from "@/components/ui/button";
import { Price } from "@/components/ui/price";
import { StockLine } from "@/components/ui/stock-line";
import { cx } from "@/components/ui/cx";
import { StickyActionBar, useOutOfView } from "@/components/ui/sticky-action-bar";
import { formatPrice } from "@/lib/money";
import { CompareButton } from "./compare-button";
import { FavoriteButton } from "./favorite-button";

interface PurchasePanelProps {
  productId: string;
  title: string;
  variants: VariantData[];
  compareAtMinor: number | null;
  basePriceMinor: number;
}

export function PurchasePanel(props: PurchasePanelProps) {
  // A catalog source (Shopify, ERP, admin) may return a product without any sellable variant.
  if (!props.variants.length)
    return (
      <div className="space-y-3">
        <p className="font-semibold">Produit indisponible</p>
        <p className="text-sm text-muted">Aucune version de ce produit n&apos;est proposée à la vente pour le moment.</p>
        <div className="grid grid-cols-2 gap-3">
          <FavoriteButton productId={props.productId} title={props.title} withLabel />
          <CompareButton productId={props.productId} title={props.title} variant="panel" />
        </div>
      </div>
    );
  return <PurchasePanelInner {...props} />;
}

function PurchasePanelInner({ productId, title, variants, compareAtMinor, basePriceMinor }: PurchasePanelProps) {
  const firstAvailable = variants.find((v) => v.stock.status !== "out") ?? variants[0];
  const [variantId, setVariantId] = useState(firstAvailable.id);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const groupId = useId();
  const variant = variants.find((v) => v.id === variantId) ?? firstAvailable;
  const optionName = Object.keys(variant.options)[0];
  const soldOut = variant.stock.status === "out";
  const maxQty = Math.max(1, Math.min(MAX_QTY, variant.stock.quantity));
  // The discount applies to the base price; size variants with their own price are shown without it.
  const compareAt = variant.priceMinor === basePriceMinor ? compareAtMinor : null;
  // Phones: once the buy row is off screen (photo first, or scrolled to the specs), the same action stays at hand.
  const [buyRow, buyRowOut] = useOutOfView<HTMLDivElement>();
  const add = () => {
    addToCart(variant.id, quantity);
    track("ADD_TO_CART", [productId]);
    setAdded(true);
  };

  return (
    <div className="space-y-5">
      <div>
        <Price priceMinor={variant.priceMinor} compareAtMinor={compareAt} size="page" />
        <p className="mt-1 text-sm text-muted">Prix de démonstration, en dirhams marocains.</p>
      </div>

      {variants.length > 1 && optionName && (
        <fieldset>
          <legend id={groupId} className="mb-2 text-[0.9375rem]">
            <span className="font-semibold">{optionName}</span> : {variant.options[optionName]}
          </legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((v) => (
              <label
                key={v.id}
                className={cx(
                  "relative inline-flex min-h-11 cursor-pointer items-center rounded-(--radius-control) border px-4 text-[0.9375rem] font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-navy",
                  v.id === variantId ? "border-ink bg-ink text-paper" : "border-line bg-white hover:border-ink",
                  v.stock.status === "out" && v.id !== variantId && "text-muted line-through decoration-1",
                )}
              >
                <input
                  type="radio"
                  name={`variant-${productId}`}
                  value={v.id}
                  checked={v.id === variantId}
                  onChange={() => {
                    setVariantId(v.id);
                    setQuantity(1);
                    setAdded(false);
                  }}
                  className="sr-only"
                />
                {v.options[optionName] ?? v.title}
                {v.stock.status === "out" && <span className="sr-only"> (épuisé)</span>}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <StockLine stock={variant.stock} verbose />

      <div ref={buyRow} className="flex flex-wrap items-stretch gap-3">
        <div className="flex items-center rounded-(--radius-control) border border-line bg-white" role="group" aria-label="Quantité">
          <button type="button" disabled={soldOut || quantity <= 1} onClick={() => setQuantity((q) => q - 1)} className="flex size-12 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:text-muted/50">
            <Minus aria-hidden size={18} />
            <span className="sr-only">Diminuer la quantité</span>
          </button>
          <output aria-live="polite" className="w-8 text-center font-semibold tabular-nums">{quantity}</output>
          <button type="button" disabled={soldOut || quantity >= maxQty} onClick={() => setQuantity((q) => q + 1)} className="flex size-12 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:text-muted/50">
            <Plus aria-hidden size={18} />
            <span className="sr-only">Augmenter la quantité</span>
          </button>
        </div>
        <button
          type="button"
          disabled={soldOut}
          onClick={add}
          className={buttonClass("primary", "lg", "min-w-48 flex-1")}
        >
          {soldOut ? "Épuisé" : "Ajouter au panier"}
        </button>
      </div>

      {/* Secondary actions side by side, under the one primary action. */}
      <div className="grid grid-cols-2 gap-3">
        <FavoriteButton productId={productId} title={title} withLabel />
        <CompareButton productId={productId} title={title} variant="panel" />
      </div>

      <div aria-live="polite">
        {added && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-(--radius-control) bg-sand px-4 py-3 text-[0.9375rem]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-success">
              <Check aria-hidden size={18} /> Ajouté au panier
            </span>
            <Link href="/cart" className="font-semibold text-navy underline underline-offset-4">Voir le panier</Link>
          </p>
        )}
      </div>

      <StickyActionBar show={buyRowOut} label="Achat rapide">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-muted">
            {title}
            {variants.length > 1 && optionName ? ` · ${variant.options[optionName]}` : ""}
          </p>
          <p className="type-price text-lg leading-tight" dir="ltr">
            {formatPrice(variant.priceMinor)}
            {quantity > 1 && <span className="ms-1.5 text-sm font-normal text-muted">× {quantity}</span>}
          </p>
        </div>
        {added ? (
          <Link href="/cart" className={buttonClass("secondary", "md", "shrink-0")}>
            <Check aria-hidden size={18} className="text-success" />
            Voir le panier
          </Link>
        ) : (
          <button type="button" disabled={soldOut} onClick={add} className={buttonClass("primary", "md", "shrink-0")}>
            {soldOut ? "Épuisé" : "Ajouter au panier"}
          </button>
        )}
      </StickyActionBar>
    </div>
  );
}
