"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { IN_STOCK, PRICE_MAX, PRICE_MIN, type FacetGroup } from "@/lib/catalog/facets";
import { buttonClass } from "@/components/ui/button";

const VISIBLE_OPTIONS = 6;

export interface FilterPanelProps {
  groups: FacetGroup[];
  /** DH, as in the URL. */
  priceMin: number | null;
  priceMax: number | null;
  inStock: boolean;
  /** Prefix for element ids: the panel is rendered twice (sidebar and drawer). */
  idPrefix: string;
}

/** Applies a change to the current URL's search params (filters are URL state, so back/forward and sharing work). */
export function useFilterNavigation() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  // Quick successive changes build on the last requested URL, not on params that have not updated yet.
  const latest = useRef<string | null>(null);
  const current = params.toString();
  useEffect(() => {
    // Forget the pending URL only once it has landed; an intermediate navigation must not drop later choices.
    if (latest.current === current) latest.current = null;
  }, [current]);
  const update = (change: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(latest.current ?? current);
    change(next);
    const qs = next.toString();
    latest.current = qs;
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { update, pending };
}

export function FilterPanel({ groups, priceMin, priceMax, inStock, idPrefix }: FilterPanelProps) {
  const { update, pending } = useFilterNavigation();
  const toggle = (param: string, value: string, on: boolean) =>
    update((next) => {
      const values = next.getAll(param).filter((v) => v !== value);
      next.delete(param);
      for (const v of on ? [...values, value] : values) next.append(param, v);
    });

  const features = groups.filter((g) => g.kind === "boolean");
  return (
    <div aria-busy={pending} className="space-y-6">
      <p role="status" className="sr-only">
        {pending ? "Mise à jour des résultats…" : ""}
      </p>
      <fieldset>
        <legend className="mb-2 font-semibold">Disponibilité</legend>
        <Check
          id={`${idPrefix}-dispo`}
          label="Disponible uniquement"
          checked={inStock}
          onChange={(on) => update((next) => (on ? next.set(IN_STOCK, "1") : next.delete(IN_STOCK)))}
        />
      </fieldset>
      <PriceForm
        // Remount when the URL changes so the fields show the applied values.
        key={`${priceMin}-${priceMax}`}
        idPrefix={idPrefix}
        priceMin={priceMin}
        priceMax={priceMax}
        onApply={(min, max) =>
          update((next) => {
            for (const [param, v] of [[PRICE_MIN, min], [PRICE_MAX, max]] as const) {
              if (v === null) next.delete(param);
              else next.set(param, String(v));
            }
          })
        }
      />
      {groups
        .filter((g) => g.kind === "values")
        .map((g) => (
          <FacetFieldset key={g.param} group={g} idPrefix={idPrefix} onToggle={toggle} />
        ))}
      {features.length > 0 && (
        // Yes/no features ("No Frost", "LED") share one group instead of repeating their name as heading and option.
        <fieldset>
          <legend className="mb-2 font-semibold">Caractéristiques</legend>
          <ul>
            {features.map(({ param, options: [o] }) => (
              <li key={param}>
                <Check
                  id={`${idPrefix}-${param}`}
                  label={o.label}
                  count={o.count}
                  checked={o.selected}
                  disabled={!o.selected && o.count === 0}
                  onChange={(on) => toggle(param, o.value, on)}
                />
              </li>
            ))}
          </ul>
        </fieldset>
      )}
    </div>
  );
}

function FacetFieldset({ group, idPrefix, onToggle }: { group: FacetGroup; idPrefix: string; onToggle: (param: string, value: string, on: boolean) => void }) {
  const [expanded, setExpanded] = useState(false);
  const hidden = group.options.length - VISIBLE_OPTIONS;
  const shown = expanded || hidden <= 1 ? group.options : group.options.slice(0, VISIBLE_OPTIONS);
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{group.label}</legend>
      <ul>
        {shown.map((o, i) => (
          <li key={o.value}>
            <Check
              // Index-based: values like "Noir/Blanc" and "Noir Blanc" must not share an id.
              id={`${idPrefix}-${group.param}-${i}`}
              label={o.label}
              count={o.count}
              checked={o.selected}
              // A value with no match left stays visible (honest count) but cannot be ticked.
              disabled={!o.selected && o.count === 0}
              onChange={(on) => onToggle(group.param, o.value, on)}
            />
          </li>
        ))}
      </ul>
      {hidden > 1 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((e) => !e)}
          className="mt-1 inline-flex min-h-11 cursor-pointer items-center text-[0.9375rem] font-medium text-navy underline underline-offset-4 hover:text-ink"
        >
          {expanded ? "Voir moins" : `Voir plus (${hidden})`}
        </button>
      )}
    </fieldset>
  );
}

function Check({
  id,
  label,
  count,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  count?: number;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
}) {
  // Ticks immediately; the server-rendered value takes over when the new results arrive.
  const [shown, setShown] = useOptimistic(checked);
  return (
    <label htmlFor={id} className={`flex min-h-11 items-center gap-3 ${disabled ? "cursor-not-allowed text-muted" : "cursor-pointer"}`}>
      <input
        id={id}
        type="checkbox"
        checked={shown}
        disabled={disabled}
        onChange={(e) => {
          const on = e.target.checked;
          startTransition(() => {
            setShown(on);
            onChange(on);
          });
        }}
        className="size-5 shrink-0 cursor-pointer accent-navy disabled:cursor-not-allowed"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="text-sm text-muted tabular-nums">{count}</span>}
    </label>
  );
}

function PriceForm({
  idPrefix,
  priceMin,
  priceMax,
  onApply,
}: {
  idPrefix: string;
  priceMin: number | null;
  priceMax: number | null;
  onApply: (min: number | null, max: number | null) => void;
}) {
  const [min, setMin] = useState(priceMin?.toString() ?? "");
  const [max, setMax] = useState(priceMax?.toString() ?? "");
  const [error, setError] = useState<string | null>(null);
  const errorId = `${idPrefix}-prix-erreur`;
  const read = (v: string) => (v.trim() === "" ? null : /^\d{1,7}$/.test(v.trim()) ? Number(v.trim()) : NaN);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const a = read(min);
        const b = read(max);
        if (Number.isNaN(a) || Number.isNaN(b)) return setError("Saisissez des montants en dirhams, sans virgule.");
        if (a !== null && b !== null && a > b) return setError("Le prix minimum dépasse le prix maximum.");
        setError(null);
        onApply(a, b);
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">Prix (DH)</legend>
        <div className="flex items-end gap-2">
          {(
            [
              ["min", "Minimum", min, setMin],
              ["max", "Maximum", max, setMax],
            ] as const
          ).map(([key, label, value, set]) => (
            <div key={key} className="min-w-0 flex-1">
              <label htmlFor={`${idPrefix}-prix-${key}`} className="text-sm text-muted">
                {label}
              </label>
              <input
                id={`${idPrefix}-prix-${key}`}
                inputMode="numeric"
                autoComplete="off"
                value={value}
                onChange={(e) => set(e.target.value)}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="mt-1 h-11 w-full rounded-(--radius-control) border border-line bg-white px-3 tabular-nums aria-invalid:border-danger"
              />
            </div>
          ))}
        </div>
        {error && (
          <p id={errorId} className="mt-2 text-sm text-danger">
            {error}
          </p>
        )}
        <button type="submit" className={buttonClass("secondary", "md", "mt-3 w-full")}>
          Appliquer le prix
        </button>
      </fieldset>
    </form>
  );
}
