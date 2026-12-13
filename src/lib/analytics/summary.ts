/** Pure shaping of event counts for the admin dashboard (unit tested; the SQL lives in ./queries.ts). */

export const PERIODS = [
  { key: "24h", label: "24 heures", ms: 24 * 3600_000 },
  { key: "7j", label: "7 jours", ms: 7 * 24 * 3600_000 },
  { key: "30j", label: "30 jours", ms: 30 * 24 * 3600_000 },
  { key: "tout", label: "Depuis le début", ms: null },
] as const;
export type Period = (typeof PERIODS)[number];

export function parsePeriod(value: unknown): Period {
  return PERIODS.find((p) => p.key === value) ?? PERIODS[1];
}

export const METRICS = [
  { type: "QR_SCAN", label: "Scans d'étiquettes", help: "Chaque scan compte, même répété." },
  { type: "PRODUCT_VIEW", label: "Fiches produit vues", help: "Un appareil compte une fois par produit et par 30 minutes." },
  { type: "COMPARE", label: "Produits comparés", help: "Produits affichés dans une comparaison d'au moins deux articles (une fois par appareil, produit et 30 minutes)." },
  { type: "ADD_TO_CART", label: "Ajouts au panier", help: "Un appareil compte une fois par produit et par 30 minutes." },
  { type: "ASSISTANT_QUESTION", label: "Questions à l'assistant", help: "Chaque question posée ; son texte n'est pas enregistré." },
  { type: "ASSISTANCE_REQUEST", label: "Demandes de vendeur", help: "Demandes envoyées en mode magasin (file de démonstration, une par appareil et produit toutes les 10 minutes)." },
  { type: "CHECKOUT_DEMO", label: "Commandes de démonstration", help: "Chaque commande fictive validée." },
] as const;
export type MetricType = (typeof METRICS)[number]["type"];

/** One row of `GROUP BY GROUPING SETS ((type, mode), (type), ())`: null means "all". */
export interface CountRow {
  type: string | null;
  mode: string | null;
  events: number;
  sessions: number;
}

export interface Counts {
  events: number;
  sessions: number;
}

export interface Metric {
  type: MetricType;
  label: string;
  help: string;
  total: Counts;
  online: Counts;
  store: Counts;
}

const ZERO: Counts = { events: 0, sessions: 0 };

/** Sessions are distinct per group: they are read from the database for each level, never added up across modes. */
export function summarize(rows: CountRow[]): { sessions: number; events: number; metrics: Metric[] } {
  const find = (type: string | null, mode: string | null): Counts => {
    const r = rows.find((x) => x.type === type && x.mode === mode);
    return r ? { events: r.events, sessions: r.sessions } : ZERO;
  };
  const overall = find(null, null);
  return {
    ...overall,
    metrics: METRICS.map((m) => ({ ...m, total: find(m.type, null), online: find(m.type, "ONLINE"), store: find(m.type, "STORE") })),
  };
}

export interface ProductRow {
  productId: string;
  title: string;
  sku: string;
  type: string;
  events: number;
}

export interface ProductActivity {
  productId: string;
  title: string;
  sku: string;
  views: number;
  scans: number;
  compares: number;
  carts: number;
}

/** Products with the most activity (views + scans first, then the rest), at most `limit`. */
export function topProducts(rows: ProductRow[], limit = 10): ProductActivity[] {
  const byId = new Map<string, ProductActivity>();
  for (const r of rows) {
    const p = byId.get(r.productId) ?? { productId: r.productId, title: r.title, sku: r.sku, views: 0, scans: 0, compares: 0, carts: 0 };
    if (r.type === "PRODUCT_VIEW") p.views += r.events;
    else if (r.type === "QR_SCAN") p.scans += r.events;
    else if (r.type === "COMPARE") p.compares += r.events;
    else if (r.type === "ADD_TO_CART") p.carts += r.events;
    byId.set(r.productId, p);
  }
  const weight = (p: ProductActivity) => p.views + p.scans;
  return [...byId.values()]
    .filter((p) => p.views + p.scans + p.compares + p.carts > 0)
    .sort((a, b) => weight(b) - weight(a) || b.carts - a.carts || b.compares - a.compares || a.sku.localeCompare(b.sku))
    .slice(0, limit);
}
