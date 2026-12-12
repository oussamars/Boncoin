"use client";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import type { AdminProduct } from "@/lib/catalog/admin";
import { formatAmount } from "@/lib/money";
import { saveProduct, type SaveState } from "../actions";
import { STATUS_HELP, STATUS_LABEL } from "../status";

const input =
  "mt-1 h-11 w-full rounded-(--radius-control) border border-line bg-white px-3 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger";
// Editable amounts without the thin no-break spaces of display formatting.
const plain = (minor: number) => formatAmount(minor).replace(/[\s  ]/g, " ");

function Field({ id, label, error, help, children }: { id: string; label: string; error?: string; help?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {help && !error && (
        <p id={`${id}-help`} className="mt-1 text-sm text-muted">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, error?: string, help?: string) => (error ? `${id}-error` : help ? `${id}-help` : undefined);

export function ProductForm({ product }: { product: AdminProduct }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveProduct, { status: "idle", message: null, errors: {} });
  const e = state.errors;
  // After a rejected save the fields show what was typed; otherwise the saved product.
  const v = (name: string, saved: string) => state.values?.[name] ?? saved;
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="id" value={product.id} />
      <Field id="title" label="Titre" error={e.title}>
        <input id="title" name="title" defaultValue={v("title", product.title)} required maxLength={120} aria-invalid={!!e.title} aria-describedby={describedBy("title", e.title)} className={input} />
      </Field>
      <Field id="subtitle" label="Sous-titre (facultatif)" error={e.subtitle}>
        <input id="subtitle" name="subtitle" defaultValue={v("subtitle", product.subtitle ?? "")} maxLength={160} aria-invalid={!!e.subtitle} aria-describedby={describedBy("subtitle", e.subtitle)} className={input} />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="price" label="Prix de vente (DH)" error={e.price} help={product.variants.some((x) => x.ownPriceMinor !== null) ? "Les versions qui ont leur propre prix le gardent." : undefined}>
          <input
            id="price"
            name="price"
            inputMode="decimal"
            defaultValue={v("price", plain(product.priceMinor))}
            required
            aria-invalid={!!e.price}
            aria-describedby={describedBy("price", e.price, product.variants.some((x) => x.ownPriceMinor !== null) ? "x" : undefined)}
            className={cx(input, "tabular-nums")}
          />
        </Field>
        <Field id="compareAt" label="Prix barré (DH, facultatif)" error={e.compareAt} help="Seulement pour une vraie réduction : supérieur au prix de vente.">
          <input
            id="compareAt"
            name="compareAt"
            inputMode="decimal"
            defaultValue={v("compareAt", product.compareAtMinor ? plain(product.compareAtMinor) : "")}
            aria-invalid={!!e.compareAt}
            aria-describedby={describedBy("compareAt", e.compareAt, "x")}
            className={cx(input, "tabular-nums")}
          />
        </Field>
      </div>
      <Field id="categoryId" label="Rayon principal" error={e.categoryId} help="Seuls les rayons du même type sont proposés, pour que les caractéristiques restent valables.">
        <select id="categoryId" name="categoryId" defaultValue={v("categoryId", product.categoryId)} aria-invalid={!!e.categoryId} aria-describedby={describedBy("categoryId", e.categoryId, "x")} className={input}>
          {product.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      <fieldset>
        <legend className="font-medium">Statut</legend>
        <div className="mt-1 space-y-1">
          {(["ACTIVE", "DRAFT", "ARCHIVED"] as const).map((s) => (
            <label key={s} className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5">
              <input type="radio" name="status" value={s} defaultChecked={v("status", product.status) === s} className="mt-1 size-4 accent-navy" />
              <span>
                <span className="font-medium">{STATUS_LABEL[s]}</span>
                <span className="block text-sm text-muted">{STATUS_HELP[s]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-medium">Stock au magasin (démo)</legend>
        <div className="mt-2 divide-y divide-line rounded-(--radius-frame) border border-line bg-white">
          {product.variants.map((variant) => {
            const id = `stock-${variant.id}`;
            const err = e[`stock:${variant.id}`];
            return (
              <div key={variant.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2">
                <label htmlFor={id} className="min-w-0 flex-1">
                  <span className="font-medium">{variant.title}</span>
                  <span className="block text-sm text-muted tabular-nums">
                    {variant.sku}
                    {variant.ownPriceMinor !== null && ` · prix propre ${formatAmount(variant.ownPriceMinor)} DH`}
                  </span>
                </label>
                <input
                  id={id}
                  name={`stock:${variant.id}`}
                  inputMode="numeric"
                  defaultValue={state.values?.[`stock:${variant.id}`] ?? String(variant.stock)}
                  aria-invalid={!!err}
                  aria-describedby={err ? `${id}-error` : undefined}
                  className="h-11 w-24 rounded-(--radius-control) border border-line bg-white px-3 text-right text-base tabular-nums focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger"
                />
                {err && (
                  <p id={`${id}-error`} className="w-full text-sm text-danger">
                    {err}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4 border-t border-line pt-5">
        <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        <p role="status" className={cx("text-[0.9375rem]", state.status === "error" ? "text-danger" : "text-success")}>
          {pending ? "" : state.message}
        </p>
      </div>
    </form>
  );
}
