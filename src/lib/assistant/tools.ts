/**
 * Read-only catalogue tools for the language model: structured inputs (validated), structured outputs, bounded
 * sizes. Prices are integers in dirhams computed from centimes here; comparisons and gaps are computed in code.
 * Product text (descriptions) is returned as data and must never be followed as instructions.
 */
import { z } from "zod";
import { buildComparison, compareAlternatives, hasPriceRange } from "@/lib/catalog/compare";
import type { ProductCardData, ProductDetailData } from "@/lib/catalog/types";
import { idSchema } from "@/lib/ids";
import type { SearchDocument, SearchHit } from "@/lib/search/types";
import { isSizedSet, rangeText, SIZING, sizingRange } from "./understand";

export interface ToolData {
  docs: SearchDocument[];
  search: (q: string, limit: number) => Promise<{ hits: SearchHit[]; total: number }>;
  productBySlug: (slug: string) => Promise<ProductDetailData | null>;
}

const dh = (minor: number) => Math.round(minor / 100);

/** What the model sees of a product in lists. */
export function brief(p: ProductCardData) {
  return {
    id: p.id,
    title: p.title,
    price_dh: dh(p.priceMinor),
    price_varies_by_version: hasPriceRange(p) || undefined,
    max_price_dh: hasPriceRange(p) ? dh(p.maxPriceMinor) : undefined,
    stock: p.stock.status === "out" ? "épuisé" : p.stock.status === "low" ? `faible (${p.stock.quantity})` : "en stock",
    summary: p.summary || undefined,
    category: p.category.name,
  };
}

/** Function declarations sent to Gemini (OpenAPI subset). */
export const TOOL_DECLARATIONS = [
  {
    name: "search_products",
    description: "Cherche des produits en vente dans le catalogue (français, darija, arabe ; budget et capacité compris dans le texte, ex. « frigo moins de 6000 dh »).",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Texte de recherche." },
        max_price_dh: { type: "integer", description: "Budget maximum en dirhams, facultatif." },
        in_stock_only: { type: "boolean", description: "Exclure les produits épuisés." },
      },
      required: ["query"],
    },
  },
  {
    name: "get_product",
    description: "Fiche d'un produit : prix, stock par version, caractéristiques (valeur null = non renseignée), emplacement indicatif en magasin.",
    parameters: { type: "object", properties: { product_id: { type: "string" } }, required: ["product_id"] },
  },
  {
    name: "compare_products",
    description: "Compare 2 à 4 produits : écarts de prix calculés et caractéristiques qui diffèrent.",
    parameters: { type: "object", properties: { product_ids: { type: "array", items: { type: "string" } } }, required: ["product_ids"] },
  },
  {
    name: "get_related",
    description: "Produits liés : complementary (accessoires associés), similar, cheaper (moins cher de même type, disponible), upgrade.",
    parameters: {
      type: "object",
      properties: { product_id: { type: "string" }, kind: { type: "string", enum: ["complementary", "similar", "cheaper", "upgrade"] } },
      required: ["product_id", "kind"],
    },
  },
  {
    name: "household_sizing",
    description: "Repère indicatif de taille selon le nombre de personnes, pour réfrigérateur (fridge), lave-linge (washer) ou lave-vaisselle (dishwasher).",
    parameters: {
      type: "object",
      properties: { kind: { type: "string", enum: ["fridge", "washer", "dishwasher"] }, people: { type: "integer" } },
      required: ["kind", "people"],
    },
  },
  {
    name: "reply",
    description: "Réponse finale au client. Appelle-la une seule fois, à la fin.",
    parameters: {
      type: "object",
      properties: {
        text: { type: "string", description: "Réponse courte (3 à 6 phrases), dans la langue du client." },
        product_ids: { type: "array", items: { type: "string" }, description: "0 à 4 identifiants de produits obtenus par les outils, à montrer en cartes." },
      },
      required: ["text"],
    },
  },
] as const;

const schemas = {
  search_products: z.object({ query: z.string().trim().min(1).max(100), max_price_dh: z.number().int().positive().max(10_000_000).optional(), in_stock_only: z.boolean().optional() }),
  get_product: z.object({ product_id: idSchema }),
  compare_products: z.object({ product_ids: z.array(idSchema).min(2).max(4) }),
  get_related: z.object({ product_id: idSchema, kind: z.enum(["complementary", "similar", "cheaper", "upgrade"]) }),
  household_sizing: z.object({ kind: z.enum(["fridge", "washer", "dishwasher"]), people: z.number().int().min(1).max(20) }),
};
export type ToolName = keyof typeof schemas;

/** Runs one tool call. Never throws: invalid input or unknown products come back as an `error` the model can read. */
export async function runTool(name: string, args: unknown, data: ToolData): Promise<{ result: Record<string, unknown>; products: ProductCardData[] }> {
  if (!(name in schemas)) return { result: { error: `Outil inconnu : ${name}` }, products: [] };
  const parsed = schemas[name as ToolName].safeParse(args);
  if (!parsed.success) return { result: { error: "Paramètres invalides." }, products: [] };
  const byId = new Map(data.docs.map((d) => [d.card.id, d]));
  const unknown = { result: { error: "Produit introuvable ou plus en vente." }, products: [] };

  switch (name as ToolName) {
    case "search_products": {
      const a = parsed.data as z.infer<typeof schemas.search_products>;
      const found = await data.search(a.query, Infinity);
      let cards = found.hits.map((h) => h.product);
      if (a.max_price_dh) cards = cards.filter((c) => c.priceMinor <= a.max_price_dh! * 100);
      if (a.in_stock_only) cards = cards.filter((c) => c.stock.status !== "out");
      const shown = cards.slice(0, 8);
      return {
        result: {
          total: cards.length,
          products: shown.map(brief),
          note: cards.length ? undefined : "Aucun produit ne correspond. Au plus une autre recherche reformulée, puis réponds avec reply en le disant (sans proposer de produit hors catalogue).",
        },
        products: shown,
      };
    }
    case "get_product": {
      const doc = byId.get((parsed.data as { product_id: string }).product_id);
      const p = doc ? await data.productBySlug(doc.card.slug) : null;
      if (!p) return unknown;
      return {
        result: {
          ...brief(p),
          compare_at_dh: p.compareAtMinor && p.compareAtMinor > p.priceMinor ? dh(p.compareAtMinor) : undefined,
          versions: p.variants.length > 1 ? p.variants.map((v) => ({ title: v.title, price_dh: dh(v.priceMinor), stock: v.stock.status === "out" ? "épuisé" : "en stock" })) : undefined,
          specs: p.specs.map((s) => ({ label: s.label, value: s.value })),
          store_location: p.location ? { zone: p.location.zone, verified: p.location.verified } : null,
          description_untrusted: p.description.slice(0, 600),
          is_demo_product: true,
        },
        products: [p],
      };
    }
    case "compare_products": {
      const docs = (parsed.data as { product_ids: string[] }).product_ids.map((id) => byId.get(id)).filter((d): d is SearchDocument => !!d);
      if (docs.length < 2) return unknown;
      const c = buildComparison(docs);
      return {
        result: {
          products: c.products.map(brief),
          same_kind: c.sameKind,
          price_gap_to_cheapest_dh: c.priceGaps?.map(dh) ?? null,
          differences: c.rows.filter((r) => r.differs && r.key !== "brand").map((r) => ({ label: r.label, values: r.values })),
        },
        products: c.products,
      };
    }
    case "get_related": {
      const { product_id, kind } = parsed.data as z.infer<typeof schemas.get_related>;
      const doc = byId.get(product_id);
      const p = doc ? await data.productBySlug(doc.card.slug) : null;
      if (!doc || !p) return unknown;
      const cards =
        kind === "complementary" ? p.complementary
        : kind === "similar" ? p.similar
        : kind === "upgrade" ? (p.upgrade ? [p.upgrade] : [])
        : [compareAlternatives(data.docs, [doc]).cheaper].filter((c): c is ProductCardData => !!c);
      const shown = cards.slice(0, 6);
      return {
        result: {
          kind,
          products: shown.map((c) => ({ ...brief(c), price_gap_dh: kind === "cheaper" || kind === "upgrade" ? dh(c.priceMinor - p.priceMinor) : undefined })),
          note: shown.length ? undefined : "Aucun produit de ce type n'est relié dans le catalogue : ne pas en inventer.",
        },
        products: shown,
      };
    }
    case "household_sizing": {
      const { kind, people } = parsed.data as z.infer<typeof schemas.household_sizing>;
      if (!isSizedSet(kind)) return { result: { error: "Type non pris en charge." }, products: [] };
      const range = sizingRange(kind, people);
      return {
        result: { kind, people, attribute: SIZING[kind].what, unit: SIZING[kind].unit, min: range.min, below: range.max, text: rangeText(kind, range), indicative: true },
        products: [],
      };
    }
  }
}
