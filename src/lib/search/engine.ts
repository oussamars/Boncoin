/**
 * In-process product search (ADR-002). Pure functions over an index built from the catalog:
 * - every query word must match the product (AND), through one of: exact or plural form, prefix,
 *   dictionary synonym, or a small typo budget (Damerau-Levenshtein);
 * - budgets, capacities and references parsed from the query become explicit filters;
 * - results are ranked by where words match (title > category > tags > specs), then availability.
 * When nothing matches every word, the best partial matches are returned and flagged as approximate.
 */
import { DICTIONARY, KEYS_BY_LENGTH, SINGLE_WORD_KEYS } from "./dictionary";
import { editDistance, typoBudget } from "./fuzzy";
import { contentTokens, normalize } from "./normalize";
import { parseQuery } from "./parse";
import type { ParsedQuery, SearchDocument, SearchHit, SearchResult } from "./types";

type Field = "sku" | "title" | "category" | "subtitle" | "brand" | "tags" | "specs";

/** Field weights: a word in the title says more about the product than one in its specs. */
const WEIGHT: Record<Field, number> = { sku: 6, title: 5, category: 4, subtitle: 2, brand: 2, tags: 2, specs: 1 };

/** Match quality per word: exact (incl. plural) > prefix > typo. */
const LEVEL = { exact: 3, prefix: 2, fuzzy: 1 } as const;

interface IndexedDoc {
  doc: SearchDocument;
  fields: [Field, string[]][];
  title: string;
  skus: string[];
}

export interface SearchIndex {
  docs: IndexedDoc[];
  /** Every distinct word in the catalog, for typo lookups. */
  vocabulary: Set<string>;
}

/** Light French plural folding: "miroirs" → "miroir", "chapeaux" → "chapeau". */
export function stem(token: string): string {
  if (token.length > 3 && /\D/.test(token) && (token.endsWith("s") || token.endsWith("x"))) return token.slice(0, -1);
  return token;
}

function specText(doc: SearchDocument): string {
  return Object.values(doc.attributes)
    .filter((v) => typeof v === "string" || typeof v === "number")
    .join(" ");
}

export function buildIndex(docs: SearchDocument[]): SearchIndex {
  const vocabulary = new Set<string>();
  const indexed = docs.map((doc) => {
    const fields: [Field, string[]][] = [
      ["sku", doc.skus.map((s) => normalize(s).replace(/ /g, ""))],
      ["title", contentTokens(doc.card.title)],
      ["category", contentTokens(doc.categories.map((c) => c.name).join(" "))],
      ["subtitle", contentTokens(doc.card.subtitle ?? "")],
      ["brand", contentTokens(doc.card.brand ?? "")],
      ["tags", contentTokens(doc.tags.join(" "))],
      ["specs", contentTokens(`${doc.card.summary} ${specText(doc)} ${doc.variantOptions.join(" ")}`)],
    ];
    for (const [, tokens] of fields) for (const t of tokens) vocabulary.add(t);
    return { doc, fields, title: contentTokens(doc.card.title).join(" "), skus: doc.skus.map((s) => s.toUpperCase()) };
  });
  return { docs: indexed, vocabulary };
}

/** Best level at which a query word matches one product word. `fuzzy` is off for words the catalog or the dictionary already knows. */
function wordLevel(q: string, t: string, fuzzy = true): number {
  if (q === t || stem(q) === stem(t)) return LEVEL.exact;
  if (/\d/.test(q)) return 0; // numbers match exactly or not at all ("4" must not match "450")
  if (q.length >= 2 && t.startsWith(q)) return LEVEL.prefix;
  if (!fuzzy) return 0;
  const budget = typoBudget(q);
  if (budget && t.length >= 4 && editDistance(q, t, budget) <= budget) return LEVEL.fuzzy;
  // Typo inside a word being typed: "refrigira" vs "refrigerateur".
  if (budget && q.length >= 5 && t.length > q.length && editDistance(q, t.slice(0, q.length), 1) <= 1) return LEVEL.fuzzy;
  return 0;
}

/** Score of one query word in one product: best level × field weight. */
function tokenScore(q: string, d: IndexedDoc, fuzzy: boolean): { score: number; level: number } {
  let best = { score: 0, level: 0 };
  for (const [field, tokens] of d.fields) {
    for (const t of tokens) {
      const level = wordLevel(q, t, fuzzy);
      if (level && level * WEIGHT[field] > best.score) best = { score: level * WEIGHT[field], level };
    }
  }
  return best;
}

interface Variant {
  tokens: string[];
  /** 1 for the customer's own words, slightly less for dictionary rewrites. */
  factor: number;
  kind: "exact" | "synonym";
}

/**
 * The query as typed, plus dictionary rewrites ("frigo" → "refrigerateur", "machine laver" → "lave linge").
 * A word within one typo of a dictionary word is read as that word ("jacuzi" → "jacuzzi").
 */
export function expand(tokens: string[], vocabulary: Set<string>): Variant[] {
  const corrected = tokens.map((t) => {
    if (DICTIONARY.has(t) || vocabulary.has(t) || typoBudget(t) === 0) return t;
    const near = SINGLE_WORD_KEYS.find((k) => k.length >= 5 && editDistance(t, k, 1) <= 1);
    return near ?? t;
  });
  const variants = new Map<string, Variant>([[tokens.join(" "), { tokens, factor: 1, kind: "exact" }]]);
  const start = corrected.join(" ");
  if (start !== tokens.join(" ")) variants.set(start, { tokens: corrected, factor: 0.95, kind: "synonym" });
  for (const key of KEYS_BY_LENGTH) {
    const re = new RegExp(`(^| )${key}( |$)`);
    for (const v of [...variants.values()]) {
      const text = v.tokens.join(" ");
      if (!re.test(text)) continue;
      for (const target of DICTIONARY.get(key)!) {
        const next = text.replace(re, `$1${target}$2`).trim();
        if (!variants.has(next)) variants.set(next, { tokens: next.split(" "), factor: 0.9, kind: "synonym" });
      }
    }
    if (variants.size > 24) break; // bounded: a query only ever has a few dictionary words
  }
  return [...variants.values()];
}

function passesFilters(d: SearchDocument, p: ParsedQuery): boolean {
  if (p.maxPriceMinor !== null && d.card.priceMinor > p.maxPriceMinor) return false;
  if (p.minPriceMinor !== null && d.card.priceMinor < p.minPriceMinor) return false;
  for (const f of p.attributes) {
    const ok = f.keys.some((k) => {
      const v = d.attributes[k as keyof typeof d.attributes];
      return typeof v === "number" && (f.min === null || v >= f.min - 1e-9) && (f.max === null || v <= f.max + 1e-9);
    });
    // Sizes sold as variants ("200 × 290 cm") count for an exact dimension.
    const inVariant =
      f.unit === "cm" && f.value !== null && d.variantOptions.some((o) => /cm/.test(o) && new RegExp(`(^|\\D)${f.value}(\\D|$)`).test(o));
    if (!ok && !inVariant) return false;
  }
  return true;
}

const hasFilters = (p: ParsedQuery) => p.maxPriceMinor !== null || p.minPriceMinor !== null || p.attributes.length > 0;

interface Scored {
  d: IndexedDoc;
  score: number;
  match: SearchHit["match"];
  /** Every word of some variant matched. */
  complete: boolean;
  /** Share of the variant's words that matched (for approximate results). */
  ratio: number;
}

/**
 * Typos are only tolerated for words the catalog does not contain (exactly or as a prefix) and that are not
 * dictionary words: "perceuse" must not match "ponceuse", nor "drill" match "grill".
 */
function fuzzyAllowed(token: string, vocabulary: Set<string>): boolean {
  if (DICTIONARY.has(token) || vocabulary.has(token)) return false;
  for (const v of vocabulary) if (v.startsWith(token) || stem(v) === stem(token)) return false;
  return true;
}

function scoreDoc(d: IndexedDoc, variants: Variant[], fuzzyOk: Set<string>): Scored | null {
  let best: Scored | null = null;
  for (const v of variants) {
    let total = 0;
    let matched = 0;
    let fuzzy = false;
    let categoryHits = 0;
    for (const q of v.tokens) {
      const s = tokenScore(q, d, fuzzyOk.has(q));
      if (s.score) {
        matched++;
        total += s.score;
        if (s.level === LEVEL.fuzzy) fuzzy = true;
        if (d.fields.find(([f]) => f === "category")![1].some((t) => wordLevel(q, t) === LEVEL.exact)) categoryHits++;
      }
    }
    const all = matched === v.tokens.length;
    let score = total * v.factor;
    if (all) {
      const phrase = v.tokens.join(" ");
      if (d.title === phrase) score += 30;
      else if (d.title.includes(phrase)) score += 12;
      // Products OF the category the customer named beat products that merely mention it.
      if (categoryHits) score += 8 * categoryHits;
    }
    if (!matched) continue;
    const candidate: Scored = { d, score, complete: all, ratio: matched / v.tokens.length, match: fuzzy ? "fuzzy" : v.kind === "synonym" ? "synonym" : "exact" };
    const better =
      !best ||
      (candidate.complete && !best.complete) ||
      (candidate.complete === best.complete && (candidate.ratio > best.ratio || (candidate.ratio === best.ratio && candidate.score > best.score)));
    if (better) best = candidate;
  }
  return best;
}

const stockRank = (d: SearchDocument) => (d.card.stock.status === "out" ? 1 : 0);

function order(a: Scored, b: Scored): number {
  return b.score - a.score || stockRank(a.d.doc) - stockRank(b.d.doc) || a.d.doc.card.sku.localeCompare(b.d.doc.card.sku);
}

export interface SearchOutcome extends SearchResult {
  /** True when no product matched every word and the hits are the closest partial matches. */
  approximate: boolean;
}

export function search(index: SearchIndex, rawQuery: string, limit = Infinity): SearchOutcome {
  const parsed = parseQuery(rawQuery);
  const empty: SearchOutcome = { parsed, hits: [], total: 0, countWithoutFilters: 0, approximate: false };

  // Reference: exact SKU (product or variant) wins outright.
  if (parsed.sku) {
    const exact = index.docs.filter((d) => d.skus.some((s) => s === parsed.sku || s.startsWith(`${parsed.sku}-`)));
    if (exact.length) {
      return { parsed, approximate: false, total: exact.length, countWithoutFilters: exact.length, hits: exact.map((d) => ({ product: d.doc.card, doc: d.doc, score: 1000, match: "sku" })) };
    }
  }

  // Only filters ("moins de 500 dh"): every product within them, cheapest first.
  if (!parsed.tokens.length) {
    if (!hasFilters(parsed)) return empty;
    const within = index.docs.filter((d) => passesFilters(d.doc, parsed));
    return {
      parsed,
      approximate: false,
      total: within.length,
      // No words to fall back to: "without the filters" would mean the whole catalog, which is not a useful suggestion.
      countWithoutFilters: within.length,
      hits: within
        .toSorted((a, b) => a.doc.card.priceMinor - b.doc.card.priceMinor)
        .slice(0, limit)
        .map((d) => ({ product: d.doc.card, doc: d.doc, score: 0, match: "filter" })),
    };
  }

  const variants = expand(parsed.tokens, index.vocabulary);
  const fuzzyOk = new Set(variants.flatMap((v) => v.tokens).filter((t) => fuzzyAllowed(t, index.vocabulary)));
  const scored = index.docs.map((d) => scoreDoc(d, variants, fuzzyOk)).filter((s): s is Scored => s !== null);

  let pool = scored.filter((s) => s.complete);
  let approximate = false;
  if (!pool.length && parsed.tokens.length >= 2) {
    // Nothing has every word: keep products matching the most words (at least half), flagged as approximate.
    const best = Math.max(0, ...scored.map((s) => s.ratio));
    pool = best >= 0.5 ? scored.filter((s) => s.ratio === best) : [];
    approximate = pool.length > 0;
  }

  const countWithoutFilters = pool.length;
  const byPrice = (a: Scored, b: Scored) => a.d.doc.card.priceMinor - b.d.doc.card.priceMinor || order(a, b);
  const kept = pool.filter((s) => passesFilters(s.d.doc, parsed)).toSorted(parsed.cheapestFirst ? byPrice : order);
  const hits = kept
    .slice(0, limit)
    .map((s) => ({ product: s.d.doc.card, doc: s.d.doc, score: Math.round(s.score * 10) / 10, match: s.match }));
  return { parsed, hits, total: kept.length, countWithoutFilters, approximate };
}
