import { describe, expect, it } from "vitest";
import { ATTRIBUTE_SETS } from "@/lib/catalog/attributes";
import {
  ATTRIBUTE_PARAMS,
  activeFilters,
  applyFilters,
  buildFacets,
  parseSelection,
  queryWithout,
  queryWithoutFilters,
} from "@/lib/catalog/facets";
import { documents } from "./search/fixture";

const inCategory = (slug: string) => documents.filter((d) => d.categories.some((c) => c.slug === slug));
const fridges = inCategory("refrigerateurs");

describe("parameters", () => {
  it("every filterable attribute has a unique URL parameter", () => {
    const keys = new Set(Object.values(ATTRIBUTE_SETS).flatMap((s) => s.filters));
    for (const k of keys) expect(ATTRIBUTE_PARAMS[k], k).toBeTruthy();
    const params = Object.values(ATTRIBUTE_PARAMS);
    expect(new Set(params).size).toBe(params.length);
  });
  it("parses and sanitises the URL", () => {
    const s = parseSelection({ prix_min: "6000", prix_max: "3000", dispo: "1", couleur: ["Noir", "Noir", " Blanc "], inconnu: "x", capacite: "a".repeat(200) });
    expect(s).toEqual({ priceMin: 300_000, priceMax: 600_000, inStock: true, values: { couleur: ["Noir", "Blanc"] } });
    expect(parseSelection({ prix_min: "-5", prix_max: "1e9" })).toMatchObject({ priceMin: null, priceMax: null });
  });
});

describe("facets", () => {
  it("offers fridge filters for fridges, only those that can narrow the list", () => {
    const groups = buildFacets(fridges, parseSelection({}));
    const params = groups.map((g) => g.param);
    expect(params).toContain("capacite");
    expect(params).toContain("no-frost");
    for (const g of groups) {
      if (g.kind === "values") expect(g.options.length, g.param).toBeGreaterThanOrEqual(2);
    }
    const capacity = groups.find((g) => g.param === "capacite")!;
    expect(capacity.options.map((o) => o.label)).toEqual(["260 L", "340 L", "450 L", "540 L"]);
  });
  it("offers no attribute filters on mixed pools, but a rayon filter for search", () => {
    const appliances = inCategory("electromenager");
    expect(buildFacets(appliances, parseSelection({})).some((g) => g.param === "capacite")).toBe(false);
    expect(buildFacets(appliances, parseSelection({}), { categories: true })[0].param).toBe("rayon");
  });
  it("counts are disjunctive within a group and conjunctive across groups", () => {
    const s = parseSelection({ capacite: "450" });
    const groups = buildFacets(fridges, s);
    const capacity = groups.find((g) => g.param === "capacite")!;
    // Other capacities keep their own counts while 450 is ticked.
    expect(capacity.options.every((o) => o.count === 1)).toBe(true);
    expect(capacity.options.find((o) => o.value === "450")!.selected).toBe(true);
    const noFrost = groups.find((g) => g.param === "no-frost")!;
    expect(noFrost.options[0].count).toBe(1);
  });
  it("applies every filter together", () => {
    const s = parseSelection({ capacite: ["450", "540"], prix_max: "9000" });
    const result = applyFilters(fridges, s);
    expect(result.every((d) => [450, 540].includes(d.attributes.capacityL as number) && d.card.priceMinor <= 900_000)).toBe(true);
    expect(applyFilters(fridges, parseSelection({ dispo: "1" })).every((d) => d.card.stock.status !== "out")).toBe(true);
  });
  it("never offers unknown values", () => {
    for (const slug of ["miroirs", "tapis", "lave-linge", "luminaire"]) {
      for (const g of buildFacets(inCategory(slug), parseSelection({}))) {
        for (const o of g.options) expect(o.label, `${slug}/${g.param}`).not.toMatch(/null|undefined|Non communiqué/);
      }
    }
  });
});

describe("review regressions", () => {
  it("cross-listed products of another kind do not hide the category's filters", () => {
    const mirrors = inCategory("miroirs");
    const intruder = { ...documents.find((d) => d.attributeSet === "decor")!, categories: [{ slug: "miroirs", name: "Miroirs" }] };
    const params = buildFacets([...mirrors, intruder], parseSelection({})).map((g) => g.param);
    expect(params).toContain("forme");
  });
  it("rayon matches every category a product is listed in", () => {
    const crossListed = documents.find((d) => d.categories.some((c) => c.slug !== d.card.category.slug && !["decoration", "maison-rangement", "cuisine", "electromenager", "salle-de-bain", "luminaire", "jardin", "bricolage"].includes(c.slug)));
    expect(crossListed, "seed has a cross-listed product").toBeTruthy();
    const other = crossListed!.categories.find((c) => c.slug !== crossListed!.card.category.slug)!;
    expect(applyFilters([crossListed!], parseSelection({ rayon: other.slug }))).toHaveLength(1);
  });
  it("rayon options are subcategories, not broad parents", () => {
    const rayon = buildFacets(inCategory("electromenager"), parseSelection({}), { categories: true }).find((g) => g.param === "rayon")!;
    expect(rayon.options.map((o) => o.value)).not.toContain("electromenager");
    expect(rayon.options.map((o) => o.value)).toContain("refrigerateurs");
  });
  it("feature filters only accept 1", () => {
    expect(parseSelection({ "no-frost": "0", led: "oui" }).values).toEqual({});
    expect(parseSelection({ "no-frost": "1" }).values).toEqual({ "no-frost": ["1"] });
  });
});

describe("active filters and links", () => {
  it("labels active filters for chips", () => {
    const s = parseSelection({ capacite: "450", "no-frost": "1", prix_max: "8000", dispo: "1" });
    const labels = activeFilters(s, buildFacets(fridges, s)).map((f) => f.label);
    expect(labels).toEqual(["Prix max. : 8 000 DH", "Disponible", "Capacité : 450 L", "No Frost"]);
  });
  it("removes one value, one filter or all filters while keeping q and tri", () => {
    const params = { q: "frigo", tri: "prix-croissant", couleur: ["Noir", "Blanc"], dispo: "1" };
    expect(queryWithout(params, "couleur", "Noir")).toBe("?q=frigo&tri=prix-croissant&couleur=Blanc&dispo=1");
    expect(queryWithout(params, "dispo")).toBe("?q=frigo&tri=prix-croissant&couleur=Noir&couleur=Blanc");
    expect(queryWithoutFilters(params)).toBe("?q=frigo&tri=prix-croissant");
    expect(queryWithoutFilters({ couleur: "Noir" })).toBe("");
  });
});
