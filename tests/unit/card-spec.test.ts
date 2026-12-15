import { describe, expect, it } from "vitest";
import { cardSpec } from "@/lib/catalog/card-spec";

describe("cardSpec", () => {
  it("keeps only what the title does not already say, at most two, with commas", () => {
    expect(cardSpec("Réfrigérateur combiné 340 L No Frost", "340 L · No Frost · Classe A+")).toBe("Classe A+");
    expect(cardSpec("Réfrigérateur américain 540 L", "540 L · No Frost · Classe A+")).toBe("No Frost, Classe A+");
    expect(cardSpec("Lave-linge 9 kg", "9 kg · 1400 tr/min · Classe A · Silencieux")).toBe("1400 tr/min, Classe A");
  });
  it("compares whole terms, not parts of longer numbers or words", () => {
    expect(cardSpec("Miroir sur pied 160 cm", "Rond · 60\u202fcm · LED")).toBe("Rond, 60\u202fcm");
    expect(cardSpec("Sac de ciment 19 kg", "9\u202fkg · Gris")).toBe("9\u202fkg, Gris");
    expect(cardSpec("Applique LED salle de bain", "LED · IP44")).toBe("IP44");
    expect(cardSpec("Applique modèle Ledger", "LED · IP44")).toBe("LED, IP44");
  });
  it("returns nothing rather than repeating the title", () => {
    expect(cardSpec("Réfrigérateur rétro 260 L", "260 L")).toBe("");
    expect(cardSpec("Vase", null)).toBe("");
  });
});
