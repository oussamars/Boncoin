import { describe, expect, it } from "vitest";
import { checkoutSchema, formatPhone, normalizeMoroccanPhone, orderLinesSchema, parseCheckout } from "@/lib/orders/form";

const base = { name: "Samira", phone: "06 12 34 56 78", email: "", fulfillment: "PICKUP", city: "", address: "" };

describe("Moroccan phone numbers", () => {
  it("accepts local and international forms", () => {
    for (const ok of ["0612345678", "06 12 34 56 78", "06.12.34.56.78", "+212 6 12 34 56 78", "00212612345678", "0528-12-34-56", "07 00 00 00 00"])
      expect(normalizeMoroccanPhone(ok), ok).toMatch(/^0[5-7]\d{8}$/);
    expect(normalizeMoroccanPhone("+212612345678")).toBe("0612345678");
  });
  it("refuses everything else", () => {
    for (const bad of ["", "061234567", "06123456789", "0812345678", "+33612345678", "abc", "06 12 34 56 7x"]) expect(normalizeMoroccanPhone(bad), bad).toBeNull();
  });
  it("formats by pairs", () => expect(formatPhone("0612345678")).toBe("06 12 34 56 78"));
});

describe("checkout form", () => {
  it("pickup needs no address", () => {
    const r = checkoutSchema.safeParse(base);
    expect(r.success && r.data.phone).toBe("0612345678");
  });
  it("delivery needs a city and an address", () => {
    const r = checkoutSchema.safeParse({ ...base, fulfillment: "DELIVERY" });
    expect(r.success).toBe(false);
    expect(r.error!.issues.map((i) => i.path[0]).sort()).toEqual(["address", "city"]);
    expect(checkoutSchema.safeParse({ ...base, fulfillment: "DELIVERY", city: "Agadir", address: "12 rue des Orangers, Tassila" }).success).toBe(true);
  });
  it("reports every field at once, delivery fields included", () => {
    const r = parseCheckout({ ...base, name: "", phone: "1", fulfillment: "DELIVERY" });
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["address", "city", "name", "phone"]);
  });
  it("reports each bad field", () => {
    const r = checkoutSchema.safeParse({ ...base, name: " ", phone: "123", email: "pas-un-email", fulfillment: "DRONE" });
    expect(r.error!.issues.map((i) => i.path[0]).sort()).toEqual(["email", "fulfillment", "name", "phone"]);
  });
});

describe("order lines", () => {
  it("carries ids and quantities only, within limits", () => {
    expect(orderLinesSchema.safeParse([{ variantId: "v_bc0034_std", quantity: 2 }]).success).toBe(true);
    expect(orderLinesSchema.safeParse([]).success).toBe(false);
    expect(orderLinesSchema.safeParse([{ variantId: "v_bc0034_std", quantity: 0 }]).success).toBe(false);
    expect(orderLinesSchema.safeParse([{ variantId: "v_bc0034_std", quantity: 11 }]).success).toBe(false);
    expect(orderLinesSchema.safeParse([{ variantId: "'; drop", quantity: 1 }]).success).toBe(false);
    expect(orderLinesSchema.safeParse([{ variantId: "v_bc0034_std", quantity: 1 }, { variantId: "v_bc0034_std", quantity: 1 }]).success).toBe(false);
  });
});
