import { describe, expect, it } from "vitest";
import { codeFromScan, normalizeQrCode } from "@/lib/qr/code";
import { demoQrCode } from "@/lib/qr/demo-codes";
import { products } from "../../prisma/seed-data/products";

describe("normalizeQrCode", () => {
  it("accepts typed variations of a code", () => {
    expect(normalizeQrCode("k7m2qx")).toBe("K7M2QX");
    expect(normalizeQrCode(" K7M-2QX ")).toBe("K7M2QX");
    expect(normalizeQrCode("KOM1LX")).toBe("K0M11X");
  });
  it("rejects anything else", () => {
    for (const bad of ["", "K7M2Q", "K7M2QXX", "K7M2Q!", "BC-00345", "../etc"]) expect(normalizeQrCode(bad), bad).toBeNull();
  });
  it("has the shape of a 4-digit SKU too: the reference form looks SKUs up first", () => {
    expect(normalizeQrCode("BC-0034")).toBe("BC0034");
  });
});

describe("codeFromScan", () => {
  it("reads label URLs from any host and bare codes", () => {
    expect(codeFromScan("https://demo.example/q/K7M2QX")).toBe("K7M2QX");
    expect(codeFromScan("http://localhost:3000/q/k7m2qx/")).toBe("K7M2QX");
    expect(codeFromScan("K7M2QX")).toBe("K7M2QX");
  });
  it("ignores unrelated QR codes", () => {
    expect(codeFromScan("https://example.com/promo")).toBeNull();
    expect(codeFromScan("https://example.com/q/K7M2QX/extra")).toBeNull();
    expect(codeFromScan("WIFI:S:boutique;T:WPA;P:secret;;")).toBeNull();
  });
});

describe("demoQrCode", () => {
  it("is stable, valid and unique across the demo catalog", () => {
    const codes = products.map((p) => demoQrCode(p.sku));
    expect(new Set(codes).size).toBe(codes.length);
    for (const c of codes) expect(normalizeQrCode(c)).toBe(c);
    expect(demoQrCode("BC-0034")).toBe(demoQrCode("BC-0034"));
    expect(demoQrCode("BC-0034", "x")).not.toBe(demoQrCode("BC-0034"));
  });
});

describe("safeReturnPath", () => {
  it("keeps same-site paths and drops the store-mode parameters", async () => {
    const { safeReturnPath } = await import("@/lib/safe-path");
    expect(safeReturnPath("/products/frigo?mode=store&qr=K22P8P")).toBe("/products/frigo");
    expect(safeReturnPath("/search?q=frigo&mode=store")).toBe("/search?q=frigo");
    for (const bad of ["https://evil.example", "//evil.example/x", "/\\evil.example", "/\tx", "javascript:alert(1)", null, 3]) expect(safeReturnPath(bad)).toBe("/");
  });
});
