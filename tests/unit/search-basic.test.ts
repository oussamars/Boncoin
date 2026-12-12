import { describe, expect, it } from "vitest";
import { normalize } from "@/lib/search/normalize";
import { expandQuery } from "@/lib/search/synonyms";

describe("normalize", () => {
  it("strips accents, case and punctuation", () => {
    expect(normalize("Réfrigérateur  No-Frost !")).toBe("refrigerateur no frost");
    expect(normalize("Machine à laver")).toBe("machine a laver");
    expect(normalize("l'œuf")).toBe("l oeuf");
  });
});

describe("expandQuery", () => {
  it("keeps the original query", () => {
    expect(expandQuery("table basse")).toEqual([["table", "basse"]]);
  });
  it("maps everyday words to catalog vocabulary", () => {
    expect(expandQuery("frigo")).toContainEqual(["refrigerateur"]);
    expect(expandQuery("mraya ronde")).toContainEqual(["miroir", "ronde"]);
    expect(expandQuery("machine a laver 9 kg")).toContainEqual(["lave", "linge", "9", "kg"]);
    expect(expandQuery("air fryer")).toContainEqual(["friteuse", "sans", "huile"]);
  });
  it("matches whole words only", () => {
    expect(expandQuery("frigorifique")).toEqual([["frigorifique"]]);
  });
});
