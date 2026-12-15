/**
 * The quiet spec line of a product card: the key specs the title does not already say ("Classe A+"), at most two,
 * joined with commas (no dot-joined meta). Spaces are normalised: values use no-break spaces ("260 L"), titles
 * regular ones. Whole terms only: "60 cm" is not in "160 cm", "9 kg" not in "19 kg", "LED" not in "Ledger".
 */
export function cardSpec(title: string, summary: string | null | undefined): string {
  const plain = (text: string) => text.toLowerCase().replace(/[\s  ]+/g, " ").trim();
  const titleText = plain(title);
  const inTitle = (part: string) => {
    const escaped = part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "u").test(titleText);
  };
  return (summary ?? "")
    .split(" · ")
    .map((part) => part.trim())
    .filter((part) => part && !inTitle(plain(part)))
    .slice(0, 2)
    .join(", ");
}
