import type { SpecRow } from "@/lib/catalog/attributes";

/** Full specification table. Unknown values are stated as such; technical terms get a plain explanation. */
export function SpecTable({ specs, sku }: { specs: SpecRow[]; sku: string }) {
  return (
    <dl className="divide-y divide-line border-y border-line">
      {specs.map((s) => (
        <div key={s.key} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-3 text-[0.9375rem]">
          <dt className="text-muted">{s.label}</dt>
          <dd>
            {s.value === null || s.value === undefined ? <span className="text-muted italic">Non communiqué</span> : <bdi>{s.value}</bdi>}
            {s.help && s.value && <p className="mt-1 text-sm text-muted">{s.help}</p>}
          </dd>
        </div>
      ))}
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-4 py-3 text-[0.9375rem]">
        <dt className="text-muted">Référence</dt>
        <dd className="tabular-nums">{sku}</dd>
      </div>
    </dl>
  );
}
