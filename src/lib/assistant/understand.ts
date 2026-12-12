/**
 * Rule-based understanding of shopper questions (French, Darija in Latin script, Arabic). Pure and unit tested:
 * the demo mode answers only what these rules recognise, and says so otherwise.
 */
import { normalize } from "@/lib/search/normalize";

export type Intent = "explain" | "family" | "cheaper" | "accessories" | "availability" | "price" | "spec" | "search";

/** Questions shown as buttons (brief §7), per context. */
export const PRODUCT_PROMPTS = [
  "Est-ce adapté à une famille de 5 ?",
  "Comparer avec un modèle moins cher",
  "Qu'est-ce que No Frost ?",
  "Quels accessoires me faut-il ?",
] as const;

export const SEARCH_PROMPTS = ["Lequel choisir pour une famille de 4 ?", "Quel est le moins cher ?"] as const;

const has = (text: string, re: RegExp) => re.test(text);

/** Terms explained from the catalogue's own definitions (attribute help texts), never from free text. */
export const GLOSSARY_TRIGGERS = {
  noFrost: /\bno ?frost\b|froid ventile/,
  energyClass: /classe (energetique|d energie)|etiquette energ|consommation (d )?(electricite|electrique|energie)|\bkwh\b/,
  spinRpm: /essorage|\btr ?min\b/,
  dualZone: /double cuve|deux cuves|2 cuves/,
  cleaning: /pyrolyse|catalyse|autonettoyant/,
  antiFog: /anti ?buee|\bbuee\b/,
  thermostatic: /thermostat/,
  ipRating: /\bip ?[0-9]{2}\b|indice de protection|etanche/,
} as const;
export type GlossaryKey = keyof typeof GLOSSARY_TRIGGERS;

export function glossaryTerm(question: string): GlossaryKey | null {
  const t = normalize(question);
  // "A++" loses its pluses in normalisation: look at the raw text as well.
  if (/\bA\+{1,3}(?![\w+])/i.test(question)) return "energyClass";
  for (const [key, re] of Object.entries(GLOSSARY_TRIGGERS)) if (has(t, re)) return key as GlossaryKey;
  return null;
}

const FAMILY = /\bfamille|\bfoyer\b|\bpersonnes?\b|\bpers\b|\benfants?\b|\bon est\b|\bnous sommes\b|\bnfar\b|\b3a2ila\b|\b3ayla\b|\b3ai?la\b|\bdrari\b|عائل|عايل|اسره|اشخاص|افراد|نفار/;
const WORDS: Record<string, number> = {
  // Not "un"/"une": in "une famille de 5" they are articles.
  seul: 1, seule: 1, deux: 2, couple: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  wahed: 1, wa7ed: 1, jouj: 2, jooj: 2, zouj: 2, tlata: 3, tleta: 3, rb3a: 4, reb3a: 4, arba3a: 4, khamsa: 5, stta: 6, setta: 6, sb3a: 7, seb3a: 7,
  واحد: 1, اثنين: 2, اثنان: 2, زوج: 2, ثلاثه: 3, تلاته: 3, اربعه: 4, ربعه: 4, خمسه: 5, سته: 6, سبعه: 7, ثمانيه: 8,
};

const NUMBER = String.raw`(\d{1,2}|[\p{L}\d]+)`;
/** The headcount itself, before any other number in the question ("2 enfants, on est 4" → 4). */
const HEADCOUNT = [
  new RegExp(String.raw`\b(?:on est|nous sommes|on (?:est|sera) a)\s+${NUMBER}`, "u"),
  new RegExp(String.raw`\b(?:famille|foyer|3a2ila|3ayla|عائله|اسره)\s+(?:de|dyal|من)?\s*${NUMBER}`, "u"),
  new RegExp(String.raw`${NUMBER}\s+(?:personnes|pers|nfar|افراد|اشخاص|نفار)\b`, "u"),
];
const toNumber = (w: string) => (/^\d+$/.test(w) && +w >= 1 && +w <= 20 ? +w : (WORDS[w] ?? null));

/** Household size in a question ("famille de 5", "on est khamsa", "عائلة من 5 أفراد"); null when none is given. */
export function familySize(question: string): number | null {
  const t = normalize(question.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)));
  if (!has(t, FAMILY) && !/\b(deux|trois|quatre|cinq|six|sept|huit) (personnes|pers)\b/.test(t)) return null;
  for (const re of HEADCOUNT) {
    const n = re.exec(t)?.[1];
    if (n && toNumber(n)) return toNumber(n);
  }
  const tokens = t.split(" ");
  // Digits first ("une famille de 5"), then number words.
  const digit = tokens.map(Number).find((n) => Number.isInteger(n) && n >= 1 && n <= 20);
  return digit ?? tokens.map((w) => WORDS[w]).find(Boolean) ?? null;
}

export function mentionsFamily(question: string) {
  return has(normalize(question), FAMILY);
}

export function hasArabicScript(question: string) {
  return /[؀-ۿ]/.test(question);
}

/** The first intent recognised, by priority (a term to explain beats everything else). */
export function detectIntent(question: string): Intent {
  const t = normalize(question);
  if (glossaryTerm(question)) return "explain";
  if (has(t, FAMILY)) return "family";
  if (has(t, /moins cher|moins chere|plus economique|plus abordable|petit budget|rkhis|rkhas|r5is|ارخص|رخيص/)) return "cheaper";
  if (has(t, /accessoire|complement|avec quoi|aller avec|ce qu il (me )?faut|quoi d autre|khass|خاص|ملحق|اكسسوار|اكسيسوار/)) return "accessories";
  if (has(t, /\bstock\b|\bdispo|disponible|reste t il|kayn|kayna|wach kayn|متوفر|موجود|\bou (se trouve|est|trouver)\b|\brayon\b|emplacement|fin kayn|فين/))
    return "availability";
  if (has(t, /\bprix\b|combien|\bcoute|bch7al|bchhal|thaman|taman|بكم|ثمن|سعر|الثمن/)) return "price";
  return "spec";
}

/**
 * Household sizing for the appliances where a common rule of thumb exists. Indicative only (shown as such):
 * habits matter more than headcount, and the catalogue holds no manufacturer recommendation.
 * Each range: [up to N people, at least min, less than max (null: no upper bound)]. Ranges follow each other
 * without overlap, so the home page guide and the assistant always give the same answer.
 */
export const SIZING = {
  fridge: { key: "capacityL", unit: "L", what: "capacité totale", ranges: [[2, 150, 300], [4, 300, 400], [5, 400, 500], [20, 500, null]] },
  washer: { key: "capacityKg", unit: "kg", what: "capacité de lavage", ranges: [[2, 5, 7], [4, 7, 9], [6, 9, 11], [20, 11, null]] },
  dishwasher: { key: "placeSettings", unit: "couverts", what: "nombre de couverts", ranges: [[2, 6, 10], [4, 10, 13], [20, 13, null]] },
} as const satisfies Record<string, { key: string; unit: string; what: string; ranges: readonly (readonly [number, number, number | null])[] }>;

/** Household a capacity suits, e.g. 340 L → "3 à 4 personnes" (home page fridge guide). */
export function householdFor(set: SizedSet, value: number): string {
  const ranges = SIZING[set].ranges;
  const i = ranges.findIndex(([, , max]) => max === null || value < max);
  const from = i <= 0 ? 1 : ranges[i - 1][0] + 1;
  const to = ranges[i][0];
  if (i === ranges.length - 1) return `${from} personnes et plus`;
  return from === to ? `${to} personnes` : `${from} à ${to} personnes`;
}

/** "au moins 300 L et moins de 400 L". */
export function rangeText(set: SizedSet, range: { min: number; max: number | null }): string {
  const u = SIZING[set].unit;
  return range.max === null ? `au moins ${range.min} ${u}` : `au moins ${range.min} ${u} et moins de ${range.max} ${u}`;
}
export type SizedSet = keyof typeof SIZING;

export function isSizedSet(set: string | null | undefined): set is SizedSet {
  return !!set && set in SIZING;
}

/** The indicative range for a household of `people`. */
export function sizingRange(set: SizedSet, people: number): { min: number; max: number | null } {
  const row = SIZING[set].ranges.find(([upTo]) => people <= upTo) ?? SIZING[set].ranges.at(-1)!;
  return { min: row[1], max: row[2] };
}

export type Fit = "small" | "fits" | "large" | "unknown";

export function fitFor(value: number | null | undefined, range: { min: number; max: number | null }): Fit {
  if (typeof value !== "number") return "unknown";
  if (value < range.min) return "small";
  if (range.max !== null && value >= range.max) return "large";
  return "fits";
}
