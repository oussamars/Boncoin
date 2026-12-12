import { describe, expect, it } from "vitest";
import { editDistance, typoBudget } from "@/lib/search/fuzzy";

describe("editDistance", () => {
  it("counts insertions, deletions, substitutions and swaps", () => {
    expect(editDistance("miroir", "miroir", 2)).toBe(0);
    expect(editDistance("mirroir", "miroir", 2)).toBe(1);
    expect(editDistance("refrigirateur", "refrigerateur", 2)).toBe(1);
    expect(editDistance("friteuse", "firteuse", 2)).toBe(1);
  });
  it("stops past the budget", () => {
    expect(editDistance("perceuse", "aspirateur", 2)).toBe(3);
  });
  it("gives no typo budget to short words or numbers", () => {
    expect(typoBudget("led")).toBe(0);
    expect(typoBudget("450")).toBe(0);
    expect(typoBudget("tapis")).toBe(1);
    expect(typoBudget("perceuse")).toBe(2);
  });
});
