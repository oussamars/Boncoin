import { describe, expect, it } from "vitest";
import { search } from "@/lib/search/engine";
import { documents, index } from "./fixture";

const titles = (q: string) => search(index, q).hits.map((h) => h.product.title);
const cats = (q: string) => new Set(search(index, q).hits.map((h) => h.product.category.slug));
const fridges = documents.filter((d) => d.card.category.slug === "refrigerateurs").length;

describe("brief §6 examples", () => {
  it("frigo, réfrigérateur, thlaja and ثلاجة all find every fridge and only fridges", () => {
    for (const q of ["frigo", "réfrigérateur", "REFRIGERATEUR", "thlaja", "ثلاجة", "fridge"]) {
      const r = search(index, q);
      expect(r.hits.length, q).toBe(fridges);
      expect(cats(q), q).toEqual(new Set(["refrigerateurs"]));
    }
  });
  it("tolerates typos: refrigirateur, mirroir, jacuzi", () => {
    expect(cats("refrigirateur")).toEqual(new Set(["refrigerateurs"]));
    expect(titles("mirroir").every((t) => t.startsWith("Miroir"))).toBe(true);
    expect(titles("jacuzi")[0]).toMatch(/^Spa/);
  });
  it("machine a laver / machina find washing machines first", () => {
    for (const q of ["machine a laver", "machine à laver", "machina"]) {
      expect(titles(q)[0], q).toMatch(/^Lave-linge/);
      expect(cats(q), q).toEqual(new Set(["lave-linge"]));
    }
  });
  it("miroir / glace / mraya / مراية find mirrors", () => {
    for (const q of ["glace", "mraya", "مراية", "مرآة"]) expect(titles(q).length && titles(q).every((t) => t.startsWith("Miroir")), q).toBe(true);
  });
  it("miroir led returns only LED mirrors", () => {
    expect(titles("miroir led")).toEqual(expect.arrayContaining(["Miroir LED anti-buée 60 × 80 cm", "Miroir LED rond Ø 70 cm"]));
    expect(titles("miroir led")).toHaveLength(2);
  });
  it("frigo moins de 5000 dh: budget becomes an explicit filter", () => {
    const r = search(index, "frigo moins de 5000 dh");
    expect(r.parsed.maxPriceMinor).toBe(500_000);
    expect(r.parsed.tokens).toEqual(["frigo"]);
    expect(r.hits.length).toBeGreaterThan(0);
    expect(r.hits.every((h) => h.product.priceMinor <= 500_000 && h.product.category.slug === "refrigerateurs")).toBe(true);
    expect(r.countWithoutFilters).toBe(fridges);
  });
  it("air fryer 6l: capacity filter keeps the 6 L fryer only", () => {
    const r = search(index, "air fryer 6l");
    expect(r.parsed.attributes[0]).toMatchObject({ keys: ["capacityL"], value: 6, label: "Capacité : 6\u00a0L" });
    expect(r.hits.map((h) => h.product.title)).toEqual(["Friteuse sans huile 6 L à hublot"]);
  });
  it("BC-0001 and variants of the reference resolve by SKU", () => {
    for (const q of ["BC-0001", "bc0001", "bc 0001"]) {
      const r = search(index, q);
      expect(r.hits).toHaveLength(1);
      expect(r.hits[0]).toMatchObject({ match: "sku", product: { sku: "BC-0001" } });
    }
    expect(search(index, "BC-0034-02").hits[0].product.sku).toBe("BC-0034");
  });
  it("robinet → mitigeurs, jacuzzi → spa and balnéo, drill → perceuse", () => {
    expect(titles("robinet").every((t) => t.startsWith("Mitigeur"))).toBe(true);
    expect(titles("jacuzzi").slice(0, 2)).toEqual(["Spa gonflable 4 places", "Baignoire balnéo 2 places"]);
    expect(titles("drill")[0]).toMatch(/^Perceuse/);
  });
});

describe("parsing", () => {
  it("reads price ranges, thousands and Arabic budgets", () => {
    expect(search(index, "frigo entre 3000 et 6000 dh").parsed).toMatchObject({ minPriceMinor: 300_000, maxPriceMinor: 600_000 });
    expect(search(index, "frigo moins de 5 000 DH").parsed.maxPriceMinor).toBe(500_000);
    expect(search(index, "tapis max 2k").parsed.maxPriceMinor).toBe(200_000);
    expect(search(index, "ثلاجة أقل من 5000 درهم").parsed).toMatchObject({ maxPriceMinor: 500_000, tokens: ["ثلاجه"] });
  });
  it("reads kg, couverts and places as attribute filters", () => {
    expect(titles("machine à laver 9 kg")).toEqual(["Lave-linge frontal 9 kg vapeur"]);
    expect(titles("lave vaisselle 12 couverts")).toEqual(["Lave-vaisselle 12 couverts"]);
    expect(titles("spa 4 places")).toEqual(["Spa gonflable 4 places"]);
  });
  it("reads decimal capacities", () => {
    expect(titles("friteuse 8,5 L")).toEqual(["Friteuse sans huile double cuve 8,5 L"]);
    expect(search(index, "friteuse 8.5l").parsed.attributes[0].value).toBe(8.5);
  });
  it("matches sizes sold as variants", () => {
    expect(titles("tapis 200 cm")).toEqual(["Tapis à poils ras motif géométrique"]);
  });
  it("household size is understood but not turned into a filter", () => {
    const r = search(index, "frigo pour 5 personnes");
    expect(r.parsed.ignored).toEqual(["5 personnes"]);
    expect(r.hits.length).toBe(fridges);
  });
  it("pas cher sorts cheapest first", () => {
    const prices = search(index, "frigo pas cher").hits.map((h) => h.product.priceMinor);
    expect(prices).toEqual(prices.toSorted((a, b) => a - b));
  });
  it("filters alone list matching products by price", () => {
    const r = search(index, "moins de 300 dh");
    expect(r.hits.length).toBeGreaterThan(0);
    expect(r.hits.every((h) => h.product.priceMinor <= 30_000)).toBe(true);
  });
});

describe("review regressions", () => {
  it("a capacity or seat range is not a price range", () => {
    const r = search(index, "lave linge de 7 a 9 kg");
    expect(r.parsed).toMatchObject({ minPriceMinor: null, maxPriceMinor: null, tokens: ["lave", "linge"] });
    expect(r.parsed.attributes[0]).toMatchObject({ min: 7, max: 9, label: "Capacité : 7 à 9\u00a0kg" });
    expect(r.hits.map((h) => h.product.title).sort()).toEqual(["Lave-linge frontal 8 kg", "Lave-linge frontal 9 kg vapeur", "Lave-linge top 7 kg"]);
  });
  it("budgets and capacities typed without a space", () => {
    expect(search(index, "frigo moins de 5000dh").parsed).toMatchObject({ tokens: ["frigo"], maxPriceMinor: 500_000 });
    const l = search(index, "frigo moins de 300l");
    expect(l.parsed).toMatchObject({ tokens: ["frigo"], maxPriceMinor: null });
    expect(l.parsed.attributes[0]).toMatchObject({ max: 300, label: "Capacité : jusqu'à 300\u00a0L" });
    expect(l.hits.map((h) => h.product.title)).toEqual(["Réfrigérateur rétro 260 L"]);
  });
  it("prices with centimes", () => {
    expect(search(index, "frigo 999,99 dh").parsed).toMatchObject({ tokens: ["frigo"], maxPriceMinor: 99_999 });
  });
  it("filter-only queries do not suggest the whole catalog", () => {
    const r = search(index, "moins de 10 dh");
    expect(r.hits).toEqual([]);
    expect(r.countWithoutFilters).toBe(0);
  });
  it("reports the full total and returns every match by default", () => {
    const r = search(index, "moins de 100000 dh");
    expect(r.total).toBe(documents.length);
    expect(r.hits).toHaveLength(documents.length);
    expect(search(index, "moins de 100000 dh", 5)).toMatchObject({ total: documents.length, hits: { length: 5 } });
  });
});

describe("ranking and honesty", () => {
  it("never invents results", () => {
    for (const q of ["xyz", "voiture", "iphone", "zzzzzz", "climatiseur"]) expect(search(index, q).hits, q).toEqual([]);
  });
  it("does not stretch typos onto other products", () => {
    expect(titles("perceuse")).not.toContain("Ponceuse orbitale 300 W");
    expect(titles("drill").some((t) => t.startsWith("Micro-ondes"))).toBe(false);
    expect(titles("ponceuse")).toEqual(["Ponceuse orbitale 300 W"]);
  });
  it("numbers match exactly", () => {
    expect(titles("refrigerateur 450")).toEqual(["Réfrigérateur 2 portes 450 L No Frost"]);
  });
  it("puts products named after the query before those that only mention it", () => {
    expect(titles("douche")[0]).toBe("Colonne de douche thermostatique");
    expect(titles("lampe")[0]).toBe("Lampe à poser pied céramique");
  });
  it("returns approximate matches only when they cover at least half the words", () => {
    const r = search(index, "frigo noir inox violet");
    expect(r.approximate).toBe(true);
    expect(r.hits.every((h) => h.product.category.slug === "refrigerateurs")).toBe(true);
    expect(search(index, "frigo licorne arc ciel").hits).toEqual([]);
  });
  it("sold-out products rank after available ones at equal relevance", () => {
    for (const q of ["frigo", "miroir", "lampe", "table"]) {
      const hits = search(index, q).hits;
      for (let i = 1; i < hits.length; i++) {
        if (hits[i - 1].score === hits[i].score && hits[i - 1].product.stock.status === "out") {
          expect(hits[i].product.stock.status, q).toBe("out");
        }
      }
    }
  });
  it("answers well under the 300 ms p95 target", () => {
    const queries = ["frigo moins de 5000 dh", "refrigirateur", "machine a laver 9 kg", "miroir led", "ثلاجة", "BC-0001", "air fryer 6l", "xyz abc", "table basse chene"];
    const times: number[] = [];
    for (let i = 0; i < 20; i++) for (const q of queries) {
      const t = performance.now();
      search(index, q);
      times.push(performance.now() - t);
    }
    times.sort((a, b) => a - b);
    expect(times[Math.floor(times.length * 0.95)]).toBeLessThan(30);
  });
});
