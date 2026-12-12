import { describe, expect, it } from "vitest";
import { discountPercent, dh, formatAmount, formatPrice } from "@/lib/money";

const NBSP = " ";

describe("money", () => {
  it("groups thousands with a no-break space, including 4-digit amounts", () => {
    expect(formatAmount(429000)).toBe(`4${NBSP}290`);
    expect(formatAmount(1349000)).toBe(`13${NBSP}490`);
    expect(formatAmount(5990000)).toBe(`59${NBSP}900`);
    expect(formatAmount(24900)).toBe("249");
  });

  it("formats prices in DH", () => {
    expect(formatPrice(899000)).toBe(`8${NBSP}990${NBSP}DH`);
  });

  it("keeps centimes when present", () => {
    expect(formatAmount(19950)).toBe("199,5");
  });

  it("rejects floats", () => {
    expect(() => formatAmount(10.5)).toThrow();
  });

  it("converts dirhams to centimes without float drift", () => {
    expect(dh(19.99)).toBe(1999);
    expect(dh(4290)).toBe(429000);
  });

  it("only reports genuine discounts", () => {
    expect(discountPercent(899000, 999000)).toBe(10);
    expect(discountPercent(899000, null)).toBeNull();
    expect(discountPercent(899000, 899000)).toBeNull();
    expect(discountPercent(899000, 100)).toBeNull();
  });
});
