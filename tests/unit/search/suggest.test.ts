import { describe, expect, it } from "vitest";
import { suggest } from "@/lib/search/suggest";
import { index } from "./fixture";

describe("suggest", () => {
  it("waits for 2 characters", () => {
    expect(suggest(index, "f").products).toEqual([]);
    expect(suggest(index, " f ").products).toEqual([]);
  });
  it("suggests while typing a word", () => {
    const s = suggest(index, "refri");
    expect(s.products[0].title).toMatch(/^Réfrigérateur/);
    expect(s.categories[0]).toMatchObject({ slug: "refrigerateurs", name: "Réfrigérateurs" });
    expect(s.total).toBeGreaterThanOrEqual(s.products.length);
  });
  it("understands Darija, Arabic and typos like the results page", () => {
    expect(suggest(index, "mraya").categories[0].slug).toBe("miroirs");
    expect(suggest(index, "ثلاجة").categories[0].slug).toBe("refrigerateurs");
    expect(suggest(index, "refrigirateur").products.length).toBeGreaterThan(0);
  });
  it("caps the list and sends only display fields", () => {
    const s = suggest(index, "table");
    expect(s.products.length).toBeLessThanOrEqual(5);
    expect(s.categories.length).toBeLessThanOrEqual(3);
    expect(Object.keys(s.products[0]).sort()).toEqual(["categoryName", "fromPrice", "id", "image", "priceMinor", "slug", "title"]);
  });
  it("stays quiet rather than guessing", () => {
    expect(suggest(index, "xyz")).toMatchObject({ products: [], categories: [], total: 0 });
    expect(suggest(index, "frigo licorne arc ciel").products).toEqual([]);
  });
});
