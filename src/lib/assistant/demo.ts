/**
 * "Mode démo": rule-based answers built only from catalogue data (product, specs, curated relations, search).
 * Every number, price and difference is computed here; nothing is invented, and unknown data is said to be unknown.
 */
import { ATTRIBUTES, formatAttributeValue, type AttributeKey } from "@/lib/catalog/attributes";
import { buildComparison, compareAlternatives, hasPriceRange } from "@/lib/catalog/compare";
import type { ProductCardData, ProductDetailData } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/money";
import { normalize } from "@/lib/search/normalize";
import type { SearchDocument, SearchHit } from "@/lib/search/types";
import type { AnswerProduct, AssistantAnswer } from "./types";
import { detectIntent, familySize, fitFor, glossaryTerm, hasArabicScript, isSizedSet, PRODUCT_PROMPTS, rangeText, SIZING, sizingRange, type Fit } from "./understand";

export interface DemoInput {
  question: string;
  product: ProductDetailData | null;
  /** Search page context: the query the shopper is looking at. */
  query: string | null;
  /** Filters are active on the search page (the assistant does not apply them). */
  filtered: boolean;
  docs: SearchDocument[];
  search: (q: string, limit: number) => Promise<{ hits: SearchHit[]; total: number }>;
}

const price = (p: ProductCardData) => `${hasPriceRange(p) ? "à partir de " : ""}${formatPrice(p.priceMinor)}`;
const stockText = (p: ProductCardData) =>
  p.stock.status === "out" ? "épuisé" : p.stock.status === "low" ? `plus que ${p.stock.quantity} en stock` : "en stock";
const inStock = (p: ProductCardData) => p.stock.status !== "out";

function answer(intent: string, paragraphs: string[], extra: Partial<AssistantAnswer> = {}): AssistantAnswer {
  return { mode: "demo", intent, paragraphs, products: [], followUps: [], searchQuery: null, ...extra };
}

function valueOf(doc: { attributes: Partial<Record<AttributeKey, unknown>> }, key: AttributeKey): number | null {
  const v = doc.attributes[key];
  return typeof v === "number" ? v : null;
}

const UNSUPPORTED = "Je ne sais pas encore répondre à cette question en mode démo.";

export async function answerDemo(input: DemoInput): Promise<AssistantAnswer> {
  const result = await route(input);
  if (hasArabicScript(input.question)) result.paragraphs.push("Réponse en français : le mode démo ne rédige pas encore en arabe.");
  return result;
}

async function route(input: DemoInput): Promise<AssistantAnswer> {
  const intent = detectIntent(input.question);
  const p = input.product;
  switch (intent) {
    case "explain":
      return explain(input);
    case "family":
      return family(input);
    case "cheaper":
      return p ? cheaper(p, input.docs) : searchAnswer(input, "cheaper");
    case "accessories":
      return p ? accessories(p) : searchAnswer(input, "accessories");
    case "availability":
      return p ? availability(p) : searchAnswer(input, "availability");
    case "price":
      return p ? priceAnswer(p) : searchAnswer(input, "price");
    default:
      return (p && specAnswer(p, input.question)) || searchAnswer(input, "search");
  }
}

function explain(input: DemoInput): AssistantAnswer {
  const key = glossaryTerm(input.question)!;
  const def = ATTRIBUTES[key];
  const paragraphs = [`${def.label} : ${"help" in def ? def.help : ""}`];
  const p = input.product;
  if (p && p.specs.some((s) => s.key === key)) {
    const v = p.attributes[key];
    const shown = formatAttributeValue(key, v);
    paragraphs.push(
      v === null || v === undefined
        ? `Pour ce produit, l'information n'est pas renseignée dans la fiche.`
        : typeof v === "boolean"
          ? `Ce produit : ${v ? "oui" : "non"}.`
          : `Ce produit : ${shown}.`,
    );
  } else if (p) {
    paragraphs.push("Cette caractéristique ne concerne pas ce type de produit.");
  }
  return answer("explain", paragraphs, { followUps: p ? [PRODUCT_PROMPTS[1], PRODUCT_PROMPTS[3]] : [] });
}

const FIT_TEXT: Record<Fit, string> = {
  fits: "dans la fourchette conseillée",
  small: "sans doute un peu juste",
  large: "plus grand que nécessaire, ce qui n'est pas un problème si vous avez la place",
  unknown: "non renseigné dans la fiche",
};

async function family(input: DemoInput): Promise<AssistantAnswer> {
  const people = familySize(input.question);
  if (!people) return answer("family", ["Combien de personnes vivent dans le foyer ?"], { followUps: ["Nous sommes 2", "Nous sommes 4", "Nous sommes 6"] });

  // The kind of appliance: the product shown, or the main kind among the search results.
  let set = input.product?.attributeSet ?? null;
  let pool: SearchDocument[] = input.docs;
  if (!input.product) {
    // The kind named in the question ("lave-linge pour 4") wins over the page's search.
    for (const text of [input.question, input.query].filter((t): t is string => !!t)) {
      const found = await input.search(text, Infinity);
      const kind = found.hits.map((h) => h.doc.attributeSet).find(isSizedSet);
      if (kind) {
        set = kind;
        pool = found.hits.map((h) => h.doc);
        break;
      }
    }
  }
  if (!isSizedSet(set))
    return answer("family", [
      input.product
        ? "Pour ce type de produit, je n'ai pas de repère lié au nombre de personnes. Regardez plutôt les dimensions dans les caractéristiques, ou demandez conseil à un vendeur."
        : "Je peux conseiller une taille pour un réfrigérateur, un lave-linge ou un lave-vaisselle. Lequel cherchez-vous ?",
    ], input.product ? {} : { followUps: [`Réfrigérateur pour ${people} personnes`, `Lave-linge pour ${people} personnes`] });

  const sizing = SIZING[set];
  const range = sizingRange(set, people);
  const paragraphs = [`Pour ${people} personne${people > 1 ? "s" : ""}, un repère courant est une ${sizing.what} d'${rangeText(set, range)}. C'est indicatif : vos habitudes comptent plus que le nombre de personnes.`];
  let fit: Fit | null = null;
  if (input.product) {
    const value = valueOf(input.product, sizing.key);
    fit = fitFor(value, range);
    paragraphs.push(value === null ? `Ce produit : ${sizing.what} ${FIT_TEXT.unknown}.` : `Ce produit : ${value} ${sizing.unit}, ${FIT_TEXT[fit]}.`);
  }
  // Products of the same kind within the range, available, cheapest first.
  const suggestions = pool
    .filter((d) => d.attributeSet === set && d.card.id !== input.product?.id && inStock(d.card) && fitFor(valueOf(d, sizing.key), range) === "fits")
    .sort((a, b) => a.card.priceMinor - b.card.priceMinor)
    .slice(0, 3)
    .map<AnswerProduct>((d) => ({ card: d.card, note: `${valueOf(d, sizing.key)} ${sizing.unit} · ${price(d.card)} · ${stockText(d.card)}` }));
  if (fit !== "fits" && suggestions.length) paragraphs.push("Dans la fourchette conseillée et disponibles :");
  else if (fit === "fits" && suggestions.length) paragraphs.push("D'autres modèles dans la même fourchette :");
  else if (!suggestions.length) paragraphs.push("Aucun autre modèle disponible du catalogue de démonstration n'entre dans cette fourchette.");
  return answer("family", paragraphs, { products: suggestions, followUps: input.product ? [PRODUCT_PROMPTS[1]] : [] });
}

function cheaper(p: ProductDetailData, docs: SearchDocument[]): AssistantAnswer {
  const self = docs.find((d) => d.card.id === p.id);
  const alt = self ? compareAlternatives(docs, [self]).cheaper : null;
  if (!alt) return answer("cheaper", [`Il n'y a pas de modèle moins cher et disponible de même type dans le rayon « ${p.category.name} » du catalogue de démonstration.`]);
  const altDoc = docs.find((d) => d.card.id === alt.id)!;
  const exact = !hasPriceRange(p) && !hasPriceRange(alt);
  const gap = p.priceMinor - alt.priceMinor;
  const paragraphs = [
    exact
      ? `${alt.title} coûte ${formatPrice(alt.priceMinor)}, soit ${formatPrice(gap)} de moins.`
      : `${alt.title} est proposé ${price(alt)} (prix selon la version choisie).`,
  ];
  const diffs = buildComparison([self!, altDoc])
    .rows.filter((r) => r.differs && r.key !== "brand" && r.values.every((v) => v !== null))
    .slice(0, 4)
    .map((r) => `${r.label} : ${r.values[0]} ici, ${r.values[1]} pour le moins cher`);
  if (diffs.length) paragraphs.push(`Ce qui change : ${diffs.join(" ; ")}.`);
  else paragraphs.push("Les caractéristiques renseignées sont les mêmes ; certaines peuvent manquer dans la fiche.");
  return answer("cheaper", paragraphs, {
    products: [{ card: alt, note: exact ? `−${formatPrice(gap)} · ${stockText(alt)}` : `${price(alt)} · ${stockText(alt)}` }],
    followUps: [PRODUCT_PROMPTS[0]],
  });
}

function accessories(p: ProductDetailData): AssistantAnswer {
  const items = p.complementary.filter(inStock);
  if (!items.length)
    return answer("accessories", [
      "Aucun accessoire n'est associé à ce produit dans le catalogue de démonstration. Je préfère ne pas en inventer : un vendeur peut vous conseiller.",
    ]);
  return answer(
    "accessories",
    ["Produits associés à celui-ci dans le catalogue (choisis pour leur usage, la compatibilité exacte reste à vérifier avec un vendeur) :"],
    { products: items.slice(0, 4).map((c) => ({ card: c, note: `${price(c)} · ${stockText(c)}` })) },
  );
}

function availability(p: ProductDetailData): AssistantAnswer {
  const paragraphs: string[] = [];
  if (p.variants.length > 1) {
    const lines = p.variants.map((v) => `${v.title} : ${v.stock.status === "out" ? "épuisé" : v.stock.status === "low" ? `plus que ${v.stock.quantity}` : "en stock"}`);
    paragraphs.push(`Stock de démonstration par version : ${lines.join(" ; ")}.`);
  } else paragraphs.push(`Stock de démonstration : ${stockText(p)}.`);
  if (p.location) paragraphs.push(p.location.verified ? `En magasin : rayon ${p.location.zone}.` : `En magasin : zone indicative « ${p.location.zone} » (repère de démonstration, non vérifié).`);
  else paragraphs.push("L'emplacement en magasin n'est pas renseigné : un vendeur peut vous orienter.");
  const products: AnswerProduct[] = [];
  if (p.stock.status === "out") {
    const alts = [...(p.upgrade ? [p.upgrade] : []), ...p.similar].filter(inStock).slice(0, 3);
    if (alts.length) paragraphs.push("Disponibles à la place :");
    products.push(...alts.map((c) => ({ card: c, note: `${price(c)} · ${stockText(c)}` })));
  }
  return answer("availability", paragraphs, { products });
}

function priceAnswer(p: ProductDetailData): AssistantAnswer {
  const paragraphs = [
    hasPriceRange(p)
      ? `Prix de démonstration : de ${formatPrice(p.priceMinor)} à ${formatPrice(p.maxPriceMinor)} selon la version.`
      : `Prix de démonstration : ${formatPrice(p.priceMinor)}.`,
  ];
  if (p.compareAtMinor && p.compareAtMinor > p.priceMinor) paragraphs.push(`Au lieu de ${formatPrice(p.compareAtMinor)}, soit ${formatPrice(p.compareAtMinor - p.priceMinor)} de remise.`);
  return answer("price", paragraphs, { followUps: [PRODUCT_PROMPTS[1]] });
}

const SPEC_WORDS = new Set(["capacite", "puissance", "couleur", "matiere", "finition", "forme", "poids", "largeur", "hauteur", "profondeur", "diametre", "tension", "batterie", "culot", "rendement", "programmes", "couverts", "places", "mandrin", "niveau", "vitesse"]);

/** A question naming a characteristic of the product ("quelle largeur ?", "consommation ?"). */
function specAnswer(p: ProductDetailData, question: string): AssistantAnswer | null {
  const q = ` ${normalize(question)} `;
  const DIMENSIONS = /dimension|taille|encombrement|\bqyas\b|\bkbir\b/;
  const asked = p.specs.filter((s) => {
    const label = normalize(s.label);
    const head = label.split(" ")[0];
    // The whole label, or its first word only when that word names the characteristic on its own.
    return q.includes(` ${label} `) || (SPEC_WORDS.has(head) && q.includes(` ${head} `)) || (DIMENSIONS.test(q) && /largeur|hauteur|profondeur|diametre/.test(label));
  });
  if (!asked.length) return null;
  return answer("spec", asked.map((s) => `${s.label} : ${s.value ?? "non renseigné dans la fiche"}.`));
}

async function searchAnswer(input: DemoInput, intent: string): Promise<AssistantAnswer> {
  const text = intent === "cheaper" && input.query ? input.query : input.question;
  const cheapest = intent === "cheaper";
  // The cheapest among all results, not only the most relevant ones.
  const found = await input.search(text, cheapest ? Infinity : 4);
  const available = found.hits.map((h) => h.product).filter(inStock);
  const hits = (cheapest ? available.sort((a, b) => a.priceMinor - b.priceMinor) : available).slice(0, 3);
  if (!hits.length)
    return answer("search", ["Je n'ai trouvé aucun produit disponible qui corresponde dans le catalogue de démonstration.", "Essayez une autre formulation, l'une des questions proposées, ou la recherche du catalogue."], {
      followUps: input.product ? [...PRODUCT_PROMPTS] : [],
      searchQuery: input.question,
    });
  return answer(
    "search",
    [
      cheapest && input.query
        ? `Les moins chers disponibles pour « ${input.query} », du moins cher au plus cher${input.filtered ? " (les filtres sélectionnés ne sont pas pris en compte)" : ""} :`
        : input.product
          ? `${UNSUPPORTED} Voici ce que la recherche du catalogue trouve :`
          : "Voici ce que la recherche du catalogue trouve :",
    ],
    { products: hits.map((c) => ({ card: c, note: `${price(c)} · ${stockText(c)}` })), searchQuery: input.question },
  );
}
