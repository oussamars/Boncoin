import { describe, expect, it } from "vitest";
import { attributesSchema, formatAttributeValue, specRows, summarize } from "@/lib/catalog/attributes";

describe("attributes", () => {
  it("summarises a fridge from structured specs", () => {
    expect(summarize("fridge", { capacityL: 450, noFrost: true, energyClass: "A++" })).toBe("450 L · No Frost · Classe A++");
  });

  it("skips unknown values in summaries instead of guessing", () => {
    expect(summarize("fridge", { capacityL: 260, noFrost: false, energyClass: null })).toBe("260 L");
  });

  it("keeps unknown values as null in spec rows", () => {
    const rows = specRows("fridge", { capacityL: 260, energyClass: null });
    expect(rows.find((r) => r.key === "energyClass")?.value).toBeNull();
  });

  it("formats units and booleans", () => {
    expect(formatAttributeValue("widthCm", 70)).toBe("70 cm");
    expect(formatAttributeValue("capacityL", 8.5)).toBe("8,5 L");
    expect(formatAttributeValue("noFrost", true)).toBe("Oui");
  });

  it("rejects unknown keys and wrong types", () => {
    expect(attributesSchema.safeParse({ capacityL: 450 }).success).toBe(true);
    expect(attributesSchema.safeParse({ madeUp: 1 }).success).toBe(false);
    expect(attributesSchema.safeParse({ capacityL: "450" }).success).toBe(false);
  });
});

describe("summarize counts", () => {
  it("names unitless counts", () => {
    expect(summarize("wellness", { seats: 2, jets: 12, widthCm: 180 })).toBe("2 places · 12 jets · 180 cm");
    expect(summarize("wellness", { seats: 1 })).toBe("1 place");
  });
});

describe("formatAttributeValue thousands", () => {
  it("groups thousands with a no-break space, never a dot", () => {
    expect(formatAttributeValue("powerW", 1700)).toBe("1 700 W");
    expect(formatAttributeValue("spinRpm", 1400)).toBe("1 400 tr/min");
    expect(formatAttributeValue("powerW", 800)).toBe("800 W");
  });
  it("keeps decimals with a comma", () => {
    expect(formatAttributeValue("batteryAh", 2.5)).toBe("2,5 Ah");
  });
});
