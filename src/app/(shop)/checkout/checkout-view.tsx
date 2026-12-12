"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { RequestErrorNotice } from "@/components/ui/request-error";
import { removeCartLines } from "@/lib/client/local-store";
import { useCartQuote } from "@/lib/client/use-cart-quote";
import { formatPrice } from "@/lib/money";
import type { CheckoutField } from "@/lib/orders/form";
import { placeOrder, type CheckoutState } from "./actions";

const inputClass =
  "mt-1 block h-12 w-full rounded-(--radius-control) border border-line bg-white px-4 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger";

export function CheckoutView({ store }: { store: { name: string; address: string } | null }) {
  const router = useRouter();
  const { cart, result, stale, error, requote } = useCartQuote();
  const [state, action, pending] = useActionState<CheckoutState, FormData>(placeOrder, { status: "idle" });
  const [delivery, setDelivery] = useState(false);
  const submitted = useRef<string[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  // The browser may restore a checked radio by itself (back navigation): show the fields that go with it.
  const hasForm = !!result;
  useEffect(() => {
    if (hasForm) setDelivery(formRef.current?.querySelector<HTMLInputElement>('input[name="fulfillment"]:checked')?.value === "DELIVERY");
  }, [hasForm]);
  const errorRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state.status === "placed") {
      router.replace(`/order/${state.orderId}`);
      removeCartLines(submitted.current);
    } else if (state.status === "error") {
      if (state.requote) requote();
      errorRef.current?.focus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  if (state.status === "placed")
    return (
      <p role="status" className="mt-8 text-muted">
        Commande enregistrée : ouverture de la confirmation…
      </p>
    );
  if (!cart.length)
    return (
      <div className="mt-8 rounded-(--radius-frame) bg-sand px-6 py-14 text-center">
        <p className="type-h3">Votre panier est vide</p>
        <p className="mx-auto mt-2 max-w-md text-muted">Ajoutez des produits avant de commander.</p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
          Parcourir le catalogue
        </Link>
      </div>
    );
  if (error) return <RequestErrorNotice message={error} onRetry={requote} />;
  if (!result)
    return (
      <div aria-busy className="mt-8 h-64 animate-pulse rounded-(--radius-frame) bg-sand motion-reduce:animate-none">
        <span className="sr-only">Calcul du récapitulatif…</span>
      </div>
    );

  const { quote } = result;
  const blocked = quote.lines.some((l) => l.issue) || quote.lines.length !== cart.length;
  const count = quote.lines.reduce((n, l) => n + l.quantity, 0);
  const errors = state.status === "error" ? state.errors : {};
  const values = state.status === "error" ? state.values : {};
  const field = (name: CheckoutField) => ({
    id: `f-${name}`,
    name,
    defaultValue: values[name] ?? "",
    "aria-invalid": !!errors[name] || undefined,
    "aria-describedby": [errors[name] && `f-${name}-error`, `f-${name}-help`].filter(Boolean).join(" ") || undefined,
  });
  const fieldError = (name: CheckoutField) =>
    errors[name] ? (
      <p id={`f-${name}-error`} className="mt-1 text-sm font-medium text-danger">
        {errors[name]}
      </p>
    ) : null;

  return (
    <div className="mt-8 grid gap-10 pb-6 lg:grid-cols-12">
      <section aria-labelledby="recap" className="lg:order-2 lg:col-span-5">
        <div className="rounded-(--radius-frame) bg-sand p-5 lg:sticky lg:top-36">
          <h2 id="recap" className="type-h3">
            Récapitulatif
          </h2>
          <ul className={cx("mt-3 divide-y divide-sand-deep transition-opacity", stale && "opacity-50")}>
            {quote.lines.map((l) => (
              <li key={l.variantId} className="flex gap-3 py-2.5 text-[0.9375rem]">
                <span className="min-w-0 flex-1">
                  {l.product.title}
                  {l.variantTitle !== "Standard" && <span className="text-muted"> · {l.variantTitle}</span>}
                  <span className="block text-sm text-muted tabular-nums">
                    {l.quantity} × {formatPrice(l.unitPriceMinor)}
                  </span>
                  {l.issue && (
                    <span className="mt-0.5 flex items-center gap-1 text-sm font-medium text-warning">
                      <TriangleAlert aria-hidden size={14} />
                      {l.issue === "out" ? "Épuisé" : `Seulement ${l.quantity} en stock`}
                    </span>
                  )}
                </span>
                <span className="font-semibold tabular-nums">{formatPrice(l.lineTotalMinor)}</span>
              </li>
            ))}
          </ul>
          <dl className={cx("mt-2 space-y-2 border-t border-sand-deep pt-3 text-[0.9375rem]", stale && "opacity-50")}>
            <div className="flex justify-between">
              <dt>Articles ({count})</dt>
              <dd className="tabular-nums">{formatPrice(quote.subtotalMinor)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-muted">
              <dt>Livraison</dt>
              <dd className="text-right">{delivery ? "Frais à confirmer" : "Retrait : sans frais"}</dd>
            </div>
            <div className="flex justify-between text-lg font-bold">
              <dt>Total articles</dt>
              <dd className="type-price">{formatPrice(quote.subtotalMinor)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-sm text-muted">Prix et stock recalculés par le serveur à la validation.</p>
          <Link href="/cart" className="mt-2 inline-flex min-h-11 items-center text-sm font-medium underline underline-offset-4">
            Modifier le panier
          </Link>
        </div>
      </section>

      <form
        ref={formRef}
        action={action}
        noValidate
        onSubmit={() => (submitted.current = cart.map((l) => l.variantId))}
        className="space-y-6 lg:order-1 lg:col-span-7"
        aria-labelledby="coords"
      >
        <input type="hidden" name="lines" value={JSON.stringify(cart)} />
        <input type="hidden" name="expected" value={quote.subtotalMinor} />
        <p ref={errorRef} tabIndex={-1} id="checkout-error" role="alert" className="text-[0.9375rem] font-medium text-danger empty:hidden focus:outline-none">
          {state.status === "error" ? state.message : ""}
        </p>

        <fieldset className="space-y-4">
          <legend id="coords" className="type-h3">
            Vos coordonnées
          </legend>
          <div>
            <label htmlFor="f-name" className="font-medium">
              Nom complet
            </label>
            <input {...field("name")} autoComplete="name" maxLength={80} className={inputClass} />
            {fieldError("name")}
          </div>
          <div>
            <label htmlFor="f-phone" className="font-medium">
              Téléphone
            </label>
            <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} className={cx(inputClass, "sm:max-w-xs")} />
            <p id="f-phone-help" className="mt-1 text-sm text-muted">
              Numéro marocain, par exemple 06 12 34 56 78.
            </p>
            {fieldError("phone")}
          </div>
          <div>
            <label htmlFor="f-email" className="font-medium">
              E-mail <span className="font-normal text-muted">(facultatif)</span>
            </label>
            <input {...field("email")} type="email" autoComplete="email" maxLength={120} className={inputClass} />
            {fieldError("email")}
          </div>
        </fieldset>

        <fieldset aria-describedby={errors.fulfillment ? "f-fulfillment-error" : undefined}>
          <legend className="type-h3">Réception</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {(
              [
                ["PICKUP", "Retrait au magasin", store ? `${store.name}, ${store.address}` : "Magasin de démonstration"],
                ["DELIVERY", "Livraison", "Frais et délai à confirmer par le magasin."],
              ] as const
            ).map(([value, label, help]) => (
              <label
                key={value}
                className="flex cursor-pointer gap-3 rounded-(--radius-control) border border-line bg-white p-4 has-checked:border-navy has-checked:ring-1 has-checked:ring-navy has-focus-visible:outline-2 has-focus-visible:outline-navy"
              >
                <input
                  type="radio"
                  name="fulfillment"
                  value={value}
                  // Uncontrolled: after each answer React resets the form to these defaults, i.e. the choice just sent.
                  defaultChecked={(values.fulfillment || "PICKUP") === value}
                  onChange={() => setDelivery(value === "DELIVERY")}
                  className="mt-1 size-4 accent-navy"
                />
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-sm text-muted">{help}</span>
                </span>
              </label>
            ))}
          </div>
          {fieldError("fulfillment")}
        </fieldset>

        {delivery && (
          <fieldset className="space-y-4">
            <legend className="sr-only">Adresse de livraison</legend>
            <div>
              <label htmlFor="f-city" className="font-medium">
                Ville
              </label>
              <input {...field("city")} autoComplete="address-level2" maxLength={60} className={cx(inputClass, "sm:max-w-xs")} />
              {fieldError("city")}
            </div>
            <div>
              <label htmlFor="f-address" className="font-medium">
                Adresse
              </label>
              <input {...field("address")} autoComplete="street-address" maxLength={200} className={inputClass} />
              {fieldError("address")}
            </div>
          </fieldset>
        )}

        <div className="border-t border-line pt-6">
          {blocked && (
            <p id="checkout-blocked" className="mb-3 flex items-start gap-1.5 text-[0.9375rem] font-medium text-warning">
              <TriangleAlert aria-hidden size={18} className="mt-0.5 shrink-0" />
              <span>
                Un article n&apos;est plus disponible dans la quantité demandée.{" "}
                <Link href="/cart" className="underline underline-offset-4">
                  Ajustez le panier
                </Link>{" "}
                pour continuer.
              </span>
            </p>
          )}
          <button
            type="submit"
            disabled={pending || stale || blocked}
            aria-describedby={blocked ? "checkout-blocked" : undefined}
            className={buttonClass("primary", "lg", "w-full sm:w-auto")}
          >
            {pending ? "Enregistrement…" : stale ? "Mise à jour des prix…" : `Valider la commande · ${formatPrice(quote.subtotalMinor)}`}
          </button>
          <p className="mt-3 text-sm text-muted">Sans paiement : la commande de démonstration est enregistrée, rien n&apos;est préparé ni livré.</p>
        </div>
      </form>
    </div>
  );
}
