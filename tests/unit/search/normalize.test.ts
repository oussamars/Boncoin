import { describe, expect, it } from "vitest";
import { contentTokens, normalize } from "@/lib/search/normalize";
import { expand } from "@/lib/search/engine";

describe("normalize", () => {
  it("strips accents, case and punctuation", () => {
    expect(normalize("Réfrigérateur  No-Frost !")).toBe("refrigerateur no frost");
    expect(normalize("Machine à laver")).toBe("machine a laver");
    expect(normalize("l'œuf")).toBe("l oeuf");
  });
  it("folds Arabic letter variants and harakat", () => {
    expect(normalize("مرآة")).toBe(normalize("مراه"));
    expect(normalize("ثلاجة")).toBe("ثلاجه");
  });
  it("drops stopwords from content tokens", () => {
    expect(contentTokens("un frigo pour la cuisine")).toEqual(["frigo", "cuisine"]);
  });
});

describe("expand", () => {
  const vocab = new Set(["table", "basse", "miroir", "rond", "lave", "linge"]);
  const tokens = (q: string) => expand(contentTokens(q), vocab).map((v) => v.tokens);
  it("keeps the original query first", () => {
    expect(tokens("table basse")).toEqual([["table", "basse"]]);
  });
  it("maps everyday words to catalog vocabulary", () => {
    expect(tokens("frigo")).toContainEqual(["refrigerateur"]);
    expect(tokens("mraya ronde")).toContainEqual(["miroir", "ronde"]);
    expect(tokens("machine a laver")).toContainEqual(["lave", "linge"]);
    expect(tokens("air fryer")).toContainEqual(["friteuse", "sans", "huile"]);
  });
  it("matches whole words only", () => {
    expect(tokens("frigorifique")).toEqual([["frigorifique"]]);
  });
});
