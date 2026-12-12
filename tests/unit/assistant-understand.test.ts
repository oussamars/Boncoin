import { describe, expect, it } from "vitest";
import { detectIntent, familySize, fitFor, glossaryTerm, hasArabicScript, householdFor, PRODUCT_PROMPTS, rangeText, sizingRange } from "@/lib/assistant/understand";

describe("intents", () => {
  it("recognises the four quick prompts", () => {
    expect(PRODUCT_PROMPTS.map(detectIntent)).toEqual(["family", "cheaper", "explain", "accessories"]);
  });
  it("understands Darija and Arabic", () => {
    expect(detectIntent("wach kayn f stock ?")).toBe("availability");
    expect(detectIntent("bch7al hada ?")).toBe("price");
    expect(detectIntent("bghit chi haja rkhisa")).toBe("cheaper");
    expect(detectIntent("هل هذا متوفر؟")).toBe("availability");
    expect(detectIntent("بكم هذا؟")).toBe("price");
    expect(detectIntent("عندي عائلة من 6 أفراد")).toBe("family");
  });
  it("prefers explaining a term", () => {
    expect(detectIntent("c'est quoi la classe énergétique A++ ?")).toBe("explain");
    expect(glossaryTerm("Ça veut dire quoi A+++ ?")).toBe("energyClass");
    expect(glossaryTerm("IP44 c'est étanche ?")).toBe("ipRating");
    expect(glossaryTerm("pyrolyse ou catalyse ?")).toBe("cleaning");
    expect(glossaryTerm("Est-il silencieux ?")).toBeNull();
    // Water is not energy: no energy-label lecture for this one.
    expect(glossaryTerm("Quelle est sa consommation d'eau ?")).toBeNull();
    expect(glossaryTerm("Quelle consommation d'électricité ?")).toBe("energyClass");
  });
  it("falls back to a spec question", () => {
    expect(detectIntent("Quelle est sa largeur ?")).toBe("spec");
  });
});

describe("household size", () => {
  it("reads digits, French, Darija and Arabic numbers", () => {
    expect(familySize("Est-ce adapté à une famille de 5 ?")).toBe(5);
    expect(familySize("nous sommes trois")).toBe(3);
    expect(familySize("on est khamsa f dar")).toBe(5);
    expect(familySize("3a2ila dyal 4")).toBe(4);
    expect(familySize("عائلة من ٦ أفراد")).toBe(6);
    expect(familySize("عائلة من خمسة أشخاص")).toBe(5);
    expect(familySize("deux personnes")).toBe(2);
    // The headcount, not the first number.
    expect(familySize("Nous avons 2 enfants, on est 4 en tout")).toBe(4);
    expect(familySize("3 chambres, famille de 6")).toBe(6);
  });
  it("returns null without a household or a number", () => {
    expect(familySize("Est-ce adapté à une grande famille ?")).toBeNull();
    expect(familySize("moins de 5000 dh")).toBeNull();
  });
});

describe("sizing", () => {
  it("gives an indicative range and a verdict", () => {
    expect(sizingRange("fridge", 5)).toEqual({ min: 400, max: 500 });
    expect(sizingRange("fridge", 9)).toEqual({ min: 500, max: null });
    expect(sizingRange("washer", 2)).toEqual({ min: 5, max: 7 });
    expect(rangeText("fridge", sizingRange("fridge", 4))).toBe("au moins 300 L et moins de 400 L");
    expect(fitFor(450, sizingRange("fridge", 5))).toBe("fits");
    expect(fitFor(260, sizingRange("fridge", 5))).toBe("small");
    expect(fitFor(540, sizingRange("fridge", 2))).toBe("large");
    expect(fitFor(400, sizingRange("fridge", 4))).toBe("large");
    expect(fitFor(null, sizingRange("fridge", 5))).toBe("unknown");
  });
  it("agrees with the home page guide, boundaries included", () => {
    expect(householdFor("fridge", 260)).toBe("1 à 2 personnes");
    expect(householdFor("fridge", 300)).toBe("3 à 4 personnes");
    expect(householdFor("fridge", 450)).toBe("5 personnes");
    expect(householdFor("fridge", 540)).toBe("6 personnes et plus");
    for (const [liters, people] of [[260, 2], [340, 4], [450, 5], [540, 6]] as const) expect(fitFor(liters, sizingRange("fridge", people))).toBe("fits");
  });
  it("spots Arabic script", () => {
    expect(hasArabicScript("بكم")).toBe(true);
    expect(hasArabicScript("bch7al")).toBe(false);
  });
});
