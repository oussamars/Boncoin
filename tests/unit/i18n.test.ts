import { describe, expect, it } from "vitest";
import { DEFAULT_LOCALE, DIRECTION, getDictionary, LOCALES } from "@/lib/i18n";

/** "chrome.actions.cart" → value, for every string of a dictionary. */
function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  return Object.entries(value as Record<string, unknown>).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

describe("dictionaries", () => {
  const fr = leaves(getDictionary("fr"));
  const ar = leaves(getDictionary("ar"));

  it("have exactly the same keys, none empty", () => {
    expect(ar.map(([k]) => k)).toEqual(fr.map(([k]) => k));
    for (const [k, v] of [...fr, ...ar]) expect(v.trim(), k).not.toBe("");
  });

  it("Arabic strings are written in Arabic script (no French left behind)", () => {
    for (const [k, v] of ar) expect(/[؀-ۿ]/.test(v), `${k}: ${v}`).toBe(true);
  });

  it("French stays the default, left to right; Arabic is prepared right to left", () => {
    expect(DEFAULT_LOCALE).toBe("fr");
    expect(LOCALES).toEqual(["fr", "ar"]);
    expect(DIRECTION).toEqual({ fr: "ltr", ar: "rtl" });
  });
});
