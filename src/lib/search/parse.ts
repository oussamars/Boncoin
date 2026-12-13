/**
 * Query parser: pulls budgets ("moins de 5000 dh"), capacities ("9 kg", "6l") and references ("BC-0034")
 * out of the text, so they become explicit filters instead of words to match.
 * Only confident patterns are parsed; anything else stays as text.
 */
import { contentTokens, normalize } from "./normalize";
import type { AttributeFilter, ParsedQuery } from "./types";

const CURRENCY = String.raw`(?:dhs?|mad|dirhams?|درهم|دراهم)`;

/** normalize(), keeping "<" / ">" as words and joining thousands ("5 000", "5.000" → "5000"). */
function prepare(raw: string): string {
  // Decimals ("8,5 L", "2.5 kg") are kept as "8p5" through normalisation; 3-digit groups stay thousands.
  const decimals = raw.replace(/(\d)[.,](\d{1,2})(?!\d)/g, "$1p$2");
  return normalize(decimals.replace(/</g, " lt ").replace(/>/g, " gt ")).replace(
    /(?<!\d)(\d{1,3})((?: \d{3})+)(?!\d)/g,
    (_, a: string, b: string) => a + b.replace(/ /g, ""),
  );
}

const BUDGET_MAX = String.raw`(?:moins de|moins que|max|maximum|jusqu a|jusqua|pas plus de|budget de|budget|sous|inferieur a|a moins de|lt|اقل من|ماكس)`;
const BUDGET_MIN = String.raw`(?:plus de|a partir de|min|minimum|au moins|superieur a|gt|اكثر من)`;

interface Unit {
  pattern: string;
  keys: string[];
  unit: string;
  /** Relative tolerance for an exact value ("450 L" also finds 440 L). */
  tolerance: number;
  /** Label prefix ("Capacité"); empty when the unit says it all ("12 couverts"). */
  name: string;
}

const fmt = (v: number) => new Intl.NumberFormat("fr-MA").format(v).replace(/[\s. ]/g, " ");

const UNITS: Unit[] = [
  { pattern: String.raw`l|litres?|liters?|لتر`, keys: ["capacityL"], unit: "L", tolerance: 0.1, name: "Capacité" },
  { pattern: String.raw`kg|kilos?|كيلو`, keys: ["capacityKg"], unit: "kg", tolerance: 0, name: "Capacité" },
  { pattern: String.raw`couverts?`, keys: ["placeSettings"], unit: "couverts", tolerance: 0, name: "" },
  { pattern: String.raw`places?`, keys: ["seats"], unit: "places", tolerance: 0, name: "" },
  { pattern: String.raw`w|watts?`, keys: ["powerW"], unit: "W", tolerance: 0.1, name: "Puissance" },
  { pattern: String.raw`cm`, keys: ["widthCm", "diameterCm", "heightCm", "depthCm"], unit: "cm", tolerance: 0.05, name: "Dimension" },
];

/** A number, possibly decimal ("8p5", see prepare) or in thousands ("2k"). */
const NUM = String.raw`(\d+(?:p\d{1,2})?k?)`;
const num = (token: string) => {
  const k = token.endsWith("k");
  const n = Number((k ? token.slice(0, -1) : token).replace("p", "."));
  return k ? n * 1000 : n;
};
/** DH amount → centimes (rounded: "999,99" → 99 999). */
const minor = (token: string) => Math.round(num(token) * 100);

function attributeFilter(u: Unit, min: number | null, max: number | null): AttributeFilter {
  const value = (v: number) => `${fmt(v)} ${u.unit}`;
  const text =
    min !== null && max !== null
      ? min === max
        ? value(min)
        : `${fmt(min)} à ${value(max)}`
      : max !== null
        ? `jusqu'à ${value(max)}`
        : `à partir de ${value(min!)}`;
  const exact = min !== null && min === max;
  return {
    keys: u.keys,
    unit: u.unit,
    value: exact ? min : null,
    min: min === null ? null : exact ? min * (1 - u.tolerance) : min,
    max: max === null ? null : exact ? max * (1 + u.tolerance) : max,
    label: u.name ? `${u.name} : ${text}` : text,
  };
}

export function parseQuery(raw: string): ParsedQuery {
  const original = raw.trim().slice(0, 100);
  let text = ` ${prepare(original)} `;
  let minPriceMinor: number | null = null;
  let maxPriceMinor: number | null = null;
  const attributes: AttributeFilter[] = [];
  let sku: string | null = null;
  const ignored: string[] = [];

  const take = (re: RegExp, fn: (m: RegExpMatchArray) => void) => {
    const m = text.match(re);
    if (m) {
      fn(m);
      text = text.replace(re, " ");
    }
  };

  // Reference: BC-0034, bc 0034, bc0034
  take(/ bc ?(\d{4}) /, (m) => (sku = `BC-${m[1]}`));

  // Units first, so "de 7 a 9 kg" or "moins de 300l" never read as prices.
  for (const u of UNITS) {
    const unit = String.raw` ?(?:${u.pattern})`;
    take(new RegExp(String.raw` (?:entre|de) ${NUM}(?:${unit})? (?:et|a) ${NUM}${unit} `), (m) => {
      const [a, b] = [num(m[1]), num(m[2])].sort((x, y) => x - y);
      attributes.push(attributeFilter(u, a, b));
    });
    take(new RegExp(String.raw` ${BUDGET_MAX} ?${NUM}${unit} `), (m) => attributes.push(attributeFilter(u, null, num(m[1]))));
    take(new RegExp(String.raw` ${BUDGET_MIN} ?${NUM}${unit} `), (m) => attributes.push(attributeFilter(u, num(m[1]), null)));
    take(new RegExp(String.raw` ${NUM}${unit} `), (m) => attributes.push(attributeFilter(u, num(m[1]), num(m[1]))));
  }

  const money = String.raw`(?: ?${CURRENCY})?`;
  // Ranges: "entre 3000 et 5000 (dh)", "de 3000 a 5000 dh"
  take(new RegExp(String.raw` (?:entre|de) ${NUM}${money} (?:et|a) ${NUM}${money} `), (m) => {
    const [a, b] = [minor(m[1]), minor(m[2])].sort((x, y) => x - y);
    minPriceMinor = a;
    maxPriceMinor = b;
  });
  // Upper budget: "moins de 5000 dh", "max 5000", "< 5000", "moins de 5000dh"
  take(new RegExp(String.raw` ${BUDGET_MAX} ?${NUM}${money} `), (m) => (maxPriceMinor = minor(m[1])));
  // Lower budget: "plus de 3000 dh", "a partir de 3000"
  take(new RegExp(String.raw` ${BUDGET_MIN} ?${NUM}${money} `), (m) => (minPriceMinor = minor(m[1])));
  // Bare amount with currency: "frigo 5000 dh" reads as a budget ceiling.
  if (maxPriceMinor === null) take(new RegExp(String.raw` ${NUM} ?${CURRENCY} `), (m) => (maxPriceMinor = minor(m[1])));

  // Price intent: "pas cher", "moins cher", "bon prix", "rkhis" → cheapest first (not a filter).
  let cheapestFirst = false;
  take(/ (?:pas cher|moins cher|bon marche|bon prix|petit prix|economique|rkhis|رخيص) /, () => (cheapestFirst = true));

  // Household size ("pour 5 personnes") is not a product attribute: dropped from matching, reported as ignored.
  take(/ (\d+) (?:personnes?|pers) /, (m) => ignored.push(`${m[1]} personnes`));

  // Currency words left alone ("prix en dh") carry no meaning for matching.
  text = text.replace(new RegExp(String.raw` (?:${CURRENCY}|lt|gt)(?= )`, "g"), " ");
  const tokens = contentTokens(text);
  return { raw: original, text: tokens.join(" "), tokens, minPriceMinor, maxPriceMinor, attributes, sku, ignored, cheapestFirst };
}

/** Customer-facing labels for parsed price filters. */
/** The text states a budget with words ("moins de 6000", "entre 3000 et 5000"), not only an amount ("100 dh"). */
export function statesBudget(raw: string): boolean {
  return new RegExp(String.raw` (?:${BUDGET_MAX}|${BUDGET_MIN}|entre|بين) `).test(` ${prepare(raw)} `);
}

export function priceLabel(p: Pick<ParsedQuery, "minPriceMinor" | "maxPriceMinor">): string | null {
  const dh = (m: number) => `${fmt(m / 100)} DH`;
  if (p.minPriceMinor !== null && p.maxPriceMinor !== null) return `Prix : ${dh(p.minPriceMinor)} à ${dh(p.maxPriceMinor)}`;
  if (p.maxPriceMinor !== null) return `Budget : jusqu'à ${dh(p.maxPriceMinor)}`;
  if (p.minPriceMinor !== null) return `Prix : à partir de ${dh(p.minPriceMinor)}`;
  return null;
}
