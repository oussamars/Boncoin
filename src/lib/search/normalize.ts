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
