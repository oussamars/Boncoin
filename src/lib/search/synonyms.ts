/**
 * Everyday words (French, Darija in Latin script, English loanwords) → catalog vocabulary.
 * Keys and values are normalised (see normalize.ts). A phrase key replaces the whole phrase.
 */
export const SYNONYMS: Record<string, string[]> = {
  frigo: ["refrigerateur"],
  frigidaire: ["refrigerateur"],
  tallaja: ["refrigerateur"],
  "machine a laver": ["lave linge"],
  "machine laver": ["lave linge"],
  machina: ["lave linge"],
  mraya: ["miroir"],
  "air fryer": ["friteuse sans huile"],
  airfryer: ["friteuse sans huile"],
  jacuzzi: ["balneo", "spa"],
  spa: ["balneo", "spa"],
  "micro onde": ["micro ondes"],
  microonde: ["micro ondes"],
  clim: ["climatiseur"],
};

/** Returns alternative token lists for a query: the original, plus each synonym-expanded variant. */
export function expandQuery(normalizedQuery: string): string[][] {
  const variants = new Set<string>([normalizedQuery]);
  for (const [key, targets] of Object.entries(SYNONYMS)) {
    const re = new RegExp(`(^| )${key}( |$)`);
    if (!re.test(normalizedQuery)) continue;
    for (const v of [...variants]) for (const t of targets) variants.add(v.replace(re, `$1${t}$2`).trim());
  }
  return [...variants].map((v) => v.split(" ").filter(Boolean));
}
