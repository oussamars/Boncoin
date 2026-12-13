import { ar } from "./ar";
import { fr, type Dictionary } from "./fr";

export type { Dictionary };
export const LOCALES = ["fr", "ar"] as const;
export type Locale = (typeof LOCALES)[number];

/** The demo is French-first; Arabic is prepared (dictionary + right-to-left layout) but not switched on. */
export const DEFAULT_LOCALE: Locale = "fr";
export const DIRECTION: Record<Locale, "ltr" | "rtl"> = { fr: "ltr", ar: "rtl" };

const dictionaries: Record<Locale, Dictionary> = { fr, ar };

export function getDictionary(locale: Locale = DEFAULT_LOCALE): Dictionary {
  return dictionaries[locale];
}
