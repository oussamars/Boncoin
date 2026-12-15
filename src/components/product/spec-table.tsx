import { ChevronDown } from "lucide-react";
import type { SpecRow } from "@/lib/catalog/attributes";

/** Rows shown before "Voir toutes les caractéristiques": enough to decide, short enough for a phone. */
export const VISIBLE_SPECS = 6;

const row = "grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-3 text-[0.9375rem]";

function Row({ spec }: { spec: SpecRow }) {
  return (
    <div className={row}>
      <dt className="text-muted">{spec.label}</dt>
      <dd>
        {spec.value === null || spec.value === undefined ? <span className="text-muted italic">Non communiqué</span> : <bdi>{spec.value}</bdi>}
        {spec.help && spec.value && <p className="mt-1 text-sm text-muted">{spec.help}</p>}
      </dd>
    </div>
  );
}

/**
 * Specification table. Unknown values are stated as such; technical terms get a plain explanation. Past the first
 * rows the rest folds into a native <details>, which works without JavaScript.
 */
export function SpecTable({ specs, sku }: { specs: SpecRow[]; sku: string }) {
  const first = specs.slice(0, VISIBLE_SPECS);
  const rest = specs.slice(VISIBLE_SPECS);
  const reference = (
    <div className={row}>
      <dt className="text-muted">Référence</dt>
      <dd className="tabular-nums">{sku}</dd>
    </div>
  );
  return (
    <div className="border-y border-line">
      <dl className="divide-y divide-line">
        {first.map((s) => (
          <Row key={s.key} spec={s} />
        ))}
        {!rest.length && reference}
      </dl>
      {rest.length > 0 && (
        <details className="group border-t border-line">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-semibold text-navy [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Voir toutes les caractéristiques ({specs.length + 1})</span>
            <span className="hidden group-open:inline">Masquer les autres caractéristiques</span>
            <ChevronDown aria-hidden size={20} className="shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
          </summary>
          <dl className="divide-y divide-line border-t border-line">
            {rest.map((s) => (
              <Row key={s.key} spec={s} />
            ))}
            {reference}
          </dl>
        </details>
      )}
    </div>
  );
}
