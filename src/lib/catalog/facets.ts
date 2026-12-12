/**
 * Listing and search filters (facets). Pure functions over search documents, so category pages and search
 * share one model. Selections live in the URL (French parameter names) and are validated here.
 * Counts are disjunctive: an option's count applies every OTHER active filter, so ticking a second colour
 * never shows a misleading zero. Unknown attribute values are never offered as options.
 */
import { ATTRIBUTE_SETS, ATTRIBUTES, formatAttributeValue, isAttributeSet, type AttributeKey } from "./attributes";
import type { SearchDocument } from "@/lib/search/types";

/** URL parameter for each filterable attribute. Every key used in ATTRIBUTE_SETS[*].filters must be here. */
export const ATTRIBUTE_PARAMS: Partial<Record<AttributeKey, string>> = {
  capacityL: "capacite",
  capacityKg: "capacite-lavage",
  noFrost: "no-frost",
  energyClass: "classe-energie",
  color: "couleur",
  type: "type",
  placeSettings: "couverts",
  installation: "installation",
  powerW: "puissance",
  shape: "forme",
  finish: "finition",
  led: "led",
  material: "matiere",
  style: "style",
  outdoor: "exterieur",
  bowls: "bacs",
  thermostatic: "thermostatique",
  induction: "induction",
  widthCm: "largeur",
  seats: "places",
  voltageV: "tension",
};

export const PRICE_MIN = "prix_min";
export const PRICE_MAX = "prix_max";
export const IN_STOCK = "dispo";
export const CATEGORY = "rayon";
export const BRAND = "marque";
/** Parameters that are not filters and survive "Tout effacer". */
export const KEEP_PARAMS = ["q", "tri"];

const MAX_VALUES = 20;
const MAX_VALUE_LENGTH = 80;

export interface FilterSelection {
  /** Centimes, inclusive. */
  priceMin: number | null;
  priceMax: number | null;
  inStock: boolean;
  /** Multi-value filters by URL parameter (rayon, marque, couleur, capacite…). */
  values: Record<string, string[]>;
}

export interface FacetOption {
  value: string;
  label: string;
  count: number;
  selected: boolean;
}

export interface FacetGroup {
  param: string;
  label: string;
  /** "boolean" = a single "has this feature" checkbox. */
  kind: "values" | "boolean";
  options: FacetOption[];
}

export interface ActiveFilter {
  param: string;
  /** Undefined for single-value filters (price, availability). */
  value?: string;
  label: string;
}

type Params = Record<string, string | string[] | undefined>;
const list = (v: string | string[] | undefined) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function dh(raw: string | string[] | undefined): number | null {
  const v = list(raw)[0];
  if (!v || !/^\d{1,7}$/.test(v.trim())) return null;
  return Number(v.trim()) * 100;
}

/** Reads filters from search params. Invalid or oversized values are ignored, never trusted. */
export function parseSelection(params: Params): FilterSelection {
  const multi = [CATEGORY, BRAND, ...Object.values(ATTRIBUTE_PARAMS)];
  const values: Record<string, string[]> = {};
  for (const p of multi) {
    const key = paramToKey.get(p);
    const boolean = !!key && ATTRIBUTES[key].kind === "boolean";
    const v = [...new Set(list(params[p]).map((x) => x.trim()).filter((x) => x && x.length <= MAX_VALUE_LENGTH && (!boolean || x === "1")))].slice(0, MAX_VALUES);
    if (v.length) values[p] = v;
  }
  let priceMin = dh(params[PRICE_MIN]);
  let priceMax = dh(params[PRICE_MAX]);
  if (priceMin !== null && priceMax !== null && priceMin > priceMax) [priceMin, priceMax] = [priceMax, priceMin];
  return { priceMin, priceMax, inStock: list(params[IN_STOCK])[0] === "1", values };
}

export function hasFilters(s: FilterSelection): boolean {
  return s.priceMin !== null || s.priceMax !== null || s.inStock || Object.keys(s.values).length > 0;
}

const paramToKey = new Map(Object.entries(ATTRIBUTE_PARAMS).map(([k, p]) => [p, k as AttributeKey]));

/** The facet value of a document for a parameter (several for categories). */
function docValues(d: SearchDocument, param: string): string[] {
  // Every category the product is listed in (cross-listings and parents), like category pages.
  if (param === CATEGORY) return d.categories.map((c) => c.slug);
  if (param === BRAND) return d.card.brand ? [d.card.brand] : [];
  const key = paramToKey.get(param);
  if (!key) return [];
  const v = d.attributes[key];
  if (v === null || v === undefined || v === "") return [];
  if (typeof v === "boolean") return v ? ["1"] : [];
  return [String(v)];
}

function matches(d: SearchDocument, s: FilterSelection, except?: string): boolean {
  if (s.priceMin !== null && d.card.priceMinor < s.priceMin) return false;
  if (s.priceMax !== null && d.card.priceMinor > s.priceMax) return false;
  if (s.inStock && d.card.stock.status === "out") return false;
  for (const [param, wanted] of Object.entries(s.values)) {
    if (param === except) continue;
    const have = docValues(d, param);
    if (!wanted.some((w) => have.includes(w))) return false;
  }
  return true;
}

export function applyFilters(docs: SearchDocument[], s: FilterSelection): SearchDocument[] {
  return docs.filter((d) => matches(d, s));
}

/** Share of the pool that must be one kind of product (attribute set) before its specific filters are offered. */
const DOMINANT_SHARE = 0.75;

/**
 * Attribute keys worth filtering on: those of the dominant kind of product. A few cross-listed products of
 * another kind (a decor item also listed in Miroirs) must not hide the filters of the category.
 */
function attributeKeys(docs: SearchDocument[]): AttributeKey[] {
  const counts = new Map<string, number>();
  for (const d of docs) if (d.attributeSet) counts.set(d.attributeSet, (counts.get(d.attributeSet) ?? 0) + 1);
  const [set, n] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? [null, 0];
  return isAttributeSet(set) && n / docs.length >= DOMINANT_SHARE ? [...ATTRIBUTE_SETS[set].filters] : [];
}

function optionLabel(param: string, value: string, docs: SearchDocument[]): string {
  if (param === CATEGORY) return docs.flatMap((d) => d.categories).find((c) => c.slug === value)?.name ?? value;
  const key = paramToKey.get(param);
  if (!key) return value;
  const def = ATTRIBUTES[key];
  if (def.kind === "number") return formatAttributeValue(key, Number(value)) ?? value;
  return value;
}

function compareOptions(param: string) {
  const key = paramToKey.get(param);
  const numeric = !!key && ATTRIBUTES[key].kind === "number";
  return (a: FacetOption, b: FacetOption) =>
    numeric ? Number(a.value) - Number(b.value) : key === "energyClass" ? a.value.localeCompare(b.value) : b.count - a.count || a.label.localeCompare(b.label, "fr");
}

/**
 * Facet groups for a pool of documents (the category, or the search hits). A group is offered only when it
 * can narrow the pool: at least two values, or a feature some products have and others do not.
 */
export function buildFacets(pool: SearchDocument[], s: FilterSelection, opts: { categories?: boolean } = {}): FacetGroup[] {
  const groups: FacetGroup[] = [];
  const params: { param: string; label: string; kind: FacetGroup["kind"] }[] = [];
  if (opts.categories) params.push({ param: CATEGORY, label: "Rayon", kind: "values" });
  for (const key of attributeKeys(pool)) {
    const param = ATTRIBUTE_PARAMS[key];
    if (param) params.push({ param, label: ATTRIBUTES[key].label, kind: ATTRIBUTES[key].kind === "boolean" ? "boolean" : "values" });
  }
  params.push({ param: BRAND, label: "Marque", kind: "values" });

  for (const { param, label, kind } of params) {
    const counts = new Map<string, number>();
    const base = pool.filter((d) => matches(d, s, param));
    for (const d of base) for (const v of docValues(d, param)) counts.set(v, (counts.get(v) ?? 0) + 1);
    // Values present in the pool at all (a selected value stays visible even when its count drops to 0).
    const present = new Set(pool.flatMap((d) => docValues(d, param)));
    if (param === CATEGORY) {
      // Offer subcategories (some product's own category), not the broad parent rayons, unless one is selected.
      const own = new Set(pool.map((d) => d.card.category.slug));
      for (const v of present) if (!own.has(v) && !(s.values[param] ?? []).includes(v)) present.delete(v);
    }
    const selected = s.values[param] ?? [];
    if (kind === "boolean") {
      const withFeature = pool.filter((d) => docValues(d, param).includes("1")).length;
      if (!selected.length && (withFeature === 0 || withFeature === pool.length)) continue;
      const key = paramToKey.get(param)!;
      const def = ATTRIBUTES[key] as { trueLabel?: string; label: string };
      groups.push({ param, label, kind, options: [{ value: "1", label: def.trueLabel ?? label, count: counts.get("1") ?? 0, selected: selected.includes("1") }] });
      continue;
    }
    if (present.size < 2 && !selected.length) continue;
    const options = [...present].map((value) => ({
      value,
      label: optionLabel(param, value, pool),
      count: counts.get(value) ?? 0,
      selected: selected.includes(value),
    }));
    groups.push({ param, label, kind, options: options.toSorted(compareOptions(param)) });
  }
  return groups;
}

const fmtDh = (minor: number) => `${new Intl.NumberFormat("fr-MA").format(minor / 100).replace(/[\s. ]/g, " ")} DH`;

/** Active filters, in display order, with customer-facing labels ("Couleur : Noir"). */
export function activeFilters(s: FilterSelection, groups: FacetGroup[]): ActiveFilter[] {
  const out: ActiveFilter[] = [];
  if (s.priceMin !== null) out.push({ param: PRICE_MIN, label: `Prix min. : ${fmtDh(s.priceMin)}` });
  if (s.priceMax !== null) out.push({ param: PRICE_MAX, label: `Prix max. : ${fmtDh(s.priceMax)}` });
  if (s.inStock) out.push({ param: IN_STOCK, label: "Disponible" });
  for (const [param, values] of Object.entries(s.values)) {
    const group = groups.find((g) => g.param === param);
    for (const value of values) {
      const option = group?.options.find((o) => o.value === value);
      const label = group?.kind === "boolean" ? (option?.label ?? group.label) : `${group?.label ?? param} : ${option?.label ?? value}`;
      out.push({ param, value, label });
    }
  }
  return out;
}

/** Query string without one filter (or one of its values); keeps everything else. */
export function queryWithout(params: Params, param: string, value?: string): string {
  const next = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    for (const x of list(v)) if (!(k === param && (value === undefined || x === value))) next.append(k, x);
  }
  const qs = next.toString();
  return qs ? `?${qs}` : "";
}

/** Query string with every filter removed (search text and sort kept). */
export function queryWithoutFilters(params: Params): string {
  const next = new URLSearchParams();
  for (const k of KEEP_PARAMS) for (const x of list(params[k])) next.append(k, x);
  const qs = next.toString();
  return qs ? `?${qs}` : "";
}
