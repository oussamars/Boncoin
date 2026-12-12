import { describe, expect, it } from "vitest";
import { buildComparison, compareAlternatives } from "@/lib/catalog/compare";
import { documents } from "./search/fixture";

const fridges = documents.filter((d) => d.card.category.slug === "refrigerateurs").sort((a, b) => a.card.priceMinor - b.card.priceMinor);

describe("buildComparison", () => {
  it("aligns the specifications of products of one kind and marks differences", () => {
    const c = buildComparison([fridges[1], fridges[2]]);
    expect(c.sameKind).toBe(true);
    const capacity = c.rows.find((r) => r.key === "capacityL")!;
    expect(capacity.values).toEqual([fridges[1].attributes.capacityL, fridges[2].attributes.capacityL].map((v) => `${v} L`));
    expect(capacity.differs).toBe(true);
    expect(c.rows.find((r) => r.key === "noFrost")?.differs).toBe(false);
  });
  it("computes price gaps in centimes from the cheapest", () => {
    const c = buildComparison([fridges[2], fridges[0]]);
    expect(c.priceGaps).toEqual([fridges[2].card.priceMinor - fridges[0].card.priceMinor, 0]);
    expect(c.priceGaps!.every(Number.isInteger)).toBe(true);
  });
  it("marks every product tied at the lowest price", () => {
    const twin = { ...fridges[1], card: { ...fridges[1].card, id: "p_twin" } };
    expect(buildComparison([fridges[1], twin, fridges[2]]).priceGaps?.slice(0, 2)).toEqual([0, 0]);
  });
  it("computes no gap when a price depends on the chosen version", () => {
    const ranged = { ...fridges[1], card: { ...fridges[1].card, id: "p_range", maxPriceMinor: fridges[1].card.priceMinor + 100_000 } };
    const c = buildComparison([ranged, fridges[2]]);
    expect(c.priceVaries).toBe(true);
    expect(c.priceGaps).toBeNull();
  });
  it("keeps rows with unknown values but drops rows nobody communicates", () => {
    const c = buildComparison(fridges);
    for (const r of c.rows) expect(r.values.some((v) => v !== null), r.key).toBe(true);
  });
  it("does not force different kinds into one spec table", () => {
    const mirror = documents.find((d) => d.attributeSet === "mirror")!;
    const c = buildComparison([fridges[0], mirror]);
    expect(c.sameKind).toBe(false);
    expect(c.rows.map((r) => r.key)).toEqual(expect.arrayContaining(["stock", "category"]));
    expect(c.rows.some((r) => r.key === "capacityL")).toBe(false);
    expect(c.kinds.map((k) => k.ids)).toEqual([[fridges[0].card.id], [mirror.card.id]]);
    expect(c.priceGaps).toBeNull();
  });
});

describe("compareAlternatives", () => {
  it("offers the closest cheaper and the next more expensive product of the same kind", () => {
    const { cheaper, upgrade } = compareAlternatives(documents, [fridges[1], fridges[2]]);
    expect(cheaper?.id).toBe(fridges[0].card.stock.status === "out" ? undefined : fridges[0].card.id);
    expect(upgrade?.id).toBe(fridges[3].card.stock.status === "out" ? undefined : fridges[3].card.id);
  });
  it("offers nothing for mixed kinds or at the ends of the range", () => {
    const mirror = documents.find((d) => d.attributeSet === "mirror")!;
    expect(compareAlternatives(documents, [fridges[0], mirror])).toEqual({ cheaper: null, upgrade: null });
    expect(compareAlternatives(documents, [fridges[0]]).cheaper).toBeNull();
  });
});
