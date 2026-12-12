/** Text normalisation shared by indexing and querying: lowercase, no accents, unified punctuation. */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // Latin diacritics
    .replace(/[ً-ٰٟ]/g, "") // Arabic harakat
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/[’'`´]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

export function tokenize(input: string): string[] {
  return normalize(input).split(" ").filter(Boolean);
}

/** Words that carry no product meaning in a query ("frigo pour la cuisine" → frigo cuisine). */
export const STOPWORDS = new Set([
  "de", "du", "des", "d", "le", "la", "les", "l", "un", "une", "pour", "a", "au", "aux", "en", "et", "avec",
  "mon", "ma", "mes", "je", "cherche", "veux", "voudrais", "the", "for",
]);

/** Normalised tokens without stopwords: the unit used for matching and for dictionary keys. */
export function contentTokens(input: string): string[] {
  return tokenize(input).filter((t) => !STOPWORDS.has(t));
}
