/**
 * Typed attribute definitions. Product.attributes is a JSON object whose keys come from ATTRIBUTES;
 * each category declares an attribute set (ordered keys, summary keys, filterable keys).
 * A value of null or a missing key means "unknown"; it is displayed as "Non communiqué", never guessed.
 */
import { z } from "zod";

type Kind = "number" | "text" | "boolean";

interface AttributeDef {
  label: string;
  kind: Kind;
  unit?: string;
  /** Label used in summaries when a boolean is true (e.g. "No Frost"). */
  trueLabel?: string;
  /** Short explanation for customers (used in store mode and by the assistant). */
  help?: string;
  /** For unitless counts: [singular, plural] noun used in summaries ("2 places", "12 jets"). */
  count?: [string, string];
}

export const ATTRIBUTES = {
  capacityL: { label: "Capacité", kind: "number", unit: "L" },
  freezerL: { label: "Volume congélateur", kind: "number", unit: "L" },
  capacityKg: { label: "Capacité de lavage", kind: "number", unit: "kg" },
  dryingKg: { label: "Capacité de séchage", kind: "number", unit: "kg" },
  noFrost: {
    label: "No Frost",
    kind: "boolean",
    trueLabel: "No Frost",
    help: "Le froid ventilé évite la formation de givre : pas besoin de dégivrer le congélateur.",
  },
  energyClass: {
    label: "Classe énergétique",
    kind: "text",
    help: "Indique la consommation d'électricité : plus la lettre est proche de A, plus l'appareil est économe.",
  },
  spinRpm: {
    label: "Vitesse d'essorage",
    kind: "number",
    unit: "tr/min",
    help: "Plus l'essorage est rapide, plus le linge sort sec de la machine.",
  },
  programs: { label: "Programmes", kind: "number" },
  placeSettings: { label: "Couverts", kind: "number", count: ["couvert", "couverts"] },
  noiseDb: { label: "Niveau sonore", kind: "number", unit: "dB" },
  powerW: { label: "Puissance", kind: "number", unit: "W" },
  voltageV: { label: "Tension", kind: "number", unit: "V" },
  batteryAh: { label: "Batterie", kind: "number", unit: "Ah" },
  dualZone: {
    label: "Double cuve",
    kind: "boolean",
    trueLabel: "Double cuve",
    help: "Deux paniers indépendants pour cuire deux aliments en même temps.",
  },
  cleaning: {
    label: "Nettoyage",
    kind: "text",
    help: "La pyrolyse brûle les salissures à très haute température ; la catalyse les absorbe pendant la cuisson.",
  },
  widthCm: { label: "Largeur", kind: "number", unit: "cm" },
  heightCm: { label: "Hauteur", kind: "number", unit: "cm" },
  depthCm: { label: "Profondeur", kind: "number", unit: "cm" },
  diameterCm: { label: "Diamètre", kind: "number", unit: "cm" },
  lengthM: { label: "Longueur", kind: "number", unit: "m" },
  surfaceM2: { label: "Surface", kind: "number", unit: "m²" },
  weightKg: { label: "Poids", kind: "number", unit: "kg" },
  color: { label: "Couleur", kind: "text" },
  material: { label: "Matière", kind: "text" },
  finish: { label: "Finition", kind: "text" },
  style: { label: "Style", kind: "text" },
  shape: { label: "Forme", kind: "text" },
  type: { label: "Type", kind: "text" },
  installation: { label: "Installation", kind: "text" },
  pieces: { label: "Nombre de pièces", kind: "number", count: ["pièce", "pièces"] },
  seats: { label: "Places", kind: "number", count: ["place", "places"] },
  jets: { label: "Jets de massage", kind: "number", count: ["jet", "jets"] },
  bowls: { label: "Nombre de bacs", kind: "number", count: ["bac", "bacs"] },
  led: { label: "Éclairage LED", kind: "boolean", trueLabel: "LED" },
  antiFog: {
    label: "Anti-buée",
    kind: "boolean",
    trueLabel: "Anti-buée",
    help: "Un film chauffant garde le miroir net après la douche.",
  },
  thermostatic: {
    label: "Thermostatique",
    kind: "boolean",
    trueLabel: "Thermostatique",
    help: "La température de l'eau reste stable, même si quelqu'un ouvre un autre robinet.",
  },
  induction: { label: "Compatible induction", kind: "boolean", trueLabel: "Induction" },
  dishwasherSafe: { label: "Passe au lave-vaisselle", kind: "boolean", trueLabel: "Lave-vaisselle" },
  outdoor: { label: "Usage extérieur", kind: "boolean", trueLabel: "Extérieur" },
  ipRating: {
    label: "Indice de protection",
    kind: "text",
    help: "IP44 résiste aux projections d'eau ; IP65 résiste aux jets d'eau et à la poussière.",
  },
  socket: { label: "Culot", kind: "text" },
  coverageM2PerL: { label: "Rendement", kind: "number", unit: "m²/L" },
  chuckMm: { label: "Mandrin", kind: "number", unit: "mm" },
  torqueNm: { label: "Couple", kind: "number", unit: "Nm" },
} as const satisfies Record<string, AttributeDef>;

export type AttributeKey = keyof typeof ATTRIBUTES;
export type AttributeValue = string | number | boolean | null;
export type Attributes = Partial<Record<AttributeKey, AttributeValue>>;

interface AttributeSet {
  /** Display order on the product page. */
  keys: AttributeKey[];
  /** Up to 3 keys for the card summary line. */
  summary: AttributeKey[];
  /** Facets offered on listing/search pages (Phase 2). */
  filters: AttributeKey[];
}

const dims: AttributeKey[] = ["widthCm", "heightCm", "depthCm"];

export const ATTRIBUTE_SETS = {
  fridge: {
    keys: ["type", "capacityL", "freezerL", "noFrost", "energyClass", "color", ...dims, "noiseDb"],
    summary: ["capacityL", "noFrost", "energyClass"],
    filters: ["capacityL", "noFrost", "energyClass", "color", "type"],
  },
  washer: {
    keys: ["type", "capacityKg", "dryingKg", "spinRpm", "energyClass", "programs", "color", ...dims, "noiseDb"],
    summary: ["capacityKg", "spinRpm", "energyClass"],
    filters: ["capacityKg", "energyClass", "type", "color"],
  },
  dishwasher: {
    keys: ["installation", "placeSettings", "programs", "energyClass", "noiseDb", "color", ...dims],
    summary: ["placeSettings", "energyClass", "noiseDb"],
    filters: ["placeSettings", "energyClass", "installation"],
  },
  cooking: {
    keys: ["type", "installation", "capacityL", "powerW", "cleaning", "energyClass", "color", ...dims],
    summary: ["capacityL", "cleaning", "energyClass"],
    filters: ["type", "installation", "capacityL"],
  },
  smallAppliance: {
    keys: ["type", "capacityL", "powerW", "dualZone", "programs", "color", "dishwasherSafe", ...dims],
    summary: ["capacityL", "powerW", "dualZone"],
    filters: ["capacityL", "powerW", "color"],
  },
  mirror: {
    keys: ["shape", "diameterCm", "widthCm", "heightCm", "material", "finish", "led", "antiFog", "installation"],
    summary: ["shape", "diameterCm", "led"],
    filters: ["shape", "finish", "led", "material"],
  },
  decor: {
    keys: ["type", "material", "color", "style", ...dims, "diameterCm", "pieces"],
    summary: ["material", "heightCm", "color"],
    filters: ["material", "color", "style"],
  },
  textile: {
    keys: ["type", "material", "color", "style", "widthCm", "heightCm", "pieces"],
    summary: ["material", "widthCm", "heightCm"],
    filters: ["material", "color", "style"],
  },
  furniture: {
    keys: ["type", "material", "finish", "color", "style", ...dims, "diameterCm", "pieces", "weightKg", "outdoor"],
    summary: ["material", "widthCm", "style"],
    filters: ["material", "color", "style"],
  },
  lighting: {
    keys: ["type", "material", "color", "socket", "powerW", "diameterCm", "heightCm", "lengthM", "ipRating", "outdoor"],
    summary: ["material", "socket", "ipRating"],
    filters: ["type", "material", "color", "outdoor"],
  },
  sink: {
    keys: ["material", "color", "bowls", "installation", ...dims],
    summary: ["material", "bowls", "widthCm"],
    filters: ["material", "color", "bowls"],
  },
  faucet: {
    keys: ["type", "finish", "material", "thermostatic", "installation", "heightCm"],
    summary: ["finish", "thermostatic", "installation"],
    filters: ["finish", "thermostatic"],
  },
  cookware: {
    keys: ["type", "pieces", "material", "induction", "dishwasherSafe", "color"],
    summary: ["pieces", "material", "induction"],
    filters: ["material", "induction"],
  },
  vanity: {
    keys: ["widthCm", "heightCm", "depthCm", "material", "finish", "color", "installation"],
    summary: ["widthCm", "finish", "installation"],
    filters: ["widthCm", "finish", "installation"],
  },
  wellness: {
    keys: ["type", "seats", "jets", "capacityL", "powerW", "material", ...dims, "diameterCm", "outdoor"],
    summary: ["seats", "jets", "widthCm"],
    filters: ["seats", "outdoor"],
  },
  waterHeater: {
    keys: ["type", "capacityL", "powerW", "installation", "energyClass", "heightCm", "diameterCm"],
    summary: ["capacityL", "powerW", "type"],
    filters: ["capacityL", "type"],
  },
  outdoor: {
    keys: ["type", "seats", "pieces", "material", "color", ...dims, "diameterCm", "surfaceM2", "lengthM"],
    summary: ["material", "seats", "pieces"],
    filters: ["material", "color", "seats"],
  },
  tool: {
    keys: ["type", "powerW", "voltageV", "batteryAh", "chuckMm", "torqueNm", "pieces", "weightKg"],
    summary: ["voltageV", "powerW", "batteryAh"],
    filters: ["voltageV", "type"],
  },
  paint: {
    keys: ["type", "capacityL", "finish", "color", "coverageM2PerL"],
    summary: ["capacityL", "finish", "coverageM2PerL"],
    filters: ["finish", "color"],
  },
} as const satisfies Record<string, AttributeSet>;

export type AttributeSetKey = keyof typeof ATTRIBUTE_SETS;

const valueSchema = z.union([z.string().max(120), z.number(), z.boolean(), z.null()]);

/** Validates an attributes object: only known keys, value types matching their definition. */
export const attributesSchema = z
  .record(z.string(), valueSchema)
  .superRefine((obj, ctx) => {
    for (const [key, value] of Object.entries(obj)) {
      const def = (ATTRIBUTES as Record<string, AttributeDef>)[key];
      if (!def) {
        ctx.addIssue({ code: "custom", message: `Attribut inconnu : ${key}`, path: [key] });
        continue;
      }
      const expected = def.kind === "text" ? "string" : def.kind;
      if (value !== null && typeof value !== expected) {
        ctx.addIssue({ code: "custom", message: `Type invalide pour ${key} (attendu ${def.kind})`, path: [key] });
      }
    }
  });

export function isAttributeSet(value: string | null | undefined): value is AttributeSetKey {
  return !!value && value in ATTRIBUTE_SETS;
}

export function getAttributeDef(key: AttributeKey): AttributeDef {
  return ATTRIBUTES[key];
}

const numberFormatter = new Intl.NumberFormat("fr-MA", { maximumFractionDigits: 1 });

/** Human value with unit, e.g. 450 L, "Oui"/"Non", or null when unknown. */
export function formatAttributeValue(key: AttributeKey, value: AttributeValue | undefined): string | null {
  if (value === null || value === undefined || value === "") return null;
  const def: AttributeDef = ATTRIBUTES[key];
  if (typeof value === "boolean") return value ? "Oui" : "Non";
  if (typeof value === "number") {
    // fr-MA groups thousands with "." (decimals use ","): normalise to a no-break space, like money.ts.
    const n = numberFormatter.format(value).replace(/[\s\u00a0\u202f.]/g, "\u00a0");
    return def.unit ? `${n} ${def.unit}` : n;
  }
  return value;
}

export interface SpecRow {
  key: AttributeKey;
  label: string;
  value: string | null;
  help?: string;
}

/** Ordered spec rows for a product page. Unknown values are kept (value null) only for keys of the set. */
export function specRows(setKey: string | null | undefined, attributes: Attributes): SpecRow[] {
  const keys: readonly AttributeKey[] = isAttributeSet(setKey)
    ? ATTRIBUTE_SETS[setKey].keys
    : (Object.keys(attributes) as AttributeKey[]).filter((k) => k in ATTRIBUTES);
  return keys
    .filter((key) => key in attributes)
    .map((key) => {
      const def: AttributeDef = ATTRIBUTES[key];
      return { key, label: def.label, value: formatAttributeValue(key, attributes[key]), help: def.help };
    });
}

/** Short card summary, e.g. "450 L · No Frost · A++". Unknown values are skipped. */
export function summarize(setKey: string | null | undefined, attributes: Attributes): string {
  if (!isAttributeSet(setKey)) return "";
  const parts: string[] = [];
  for (const key of ATTRIBUTE_SETS[setKey].summary) {
    const value = attributes[key];
    const def: AttributeDef = ATTRIBUTES[key];
    if (value === null || value === undefined) continue;
    if (typeof value === "boolean") {
      if (value && def.trueLabel) parts.push(def.trueLabel);
      continue;
    }
    if (key === "energyClass") {
      parts.push(`Classe ${value}`);
      continue;
    }
    if (typeof value === "number" && def.count) {
      parts.push(`${value}\u00a0${value > 1 ? def.count[1] : def.count[0]}`);
      continue;
    }
    const formatted = formatAttributeValue(key, value);
    if (formatted) parts.push(formatted);
  }
  return parts.join(" · ");
}
