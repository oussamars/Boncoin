import { describe, expect, it } from "vitest";
import { METRICS, parsePeriod, summarize, topProducts } from "@/lib/analytics/summary";

describe("periods", () => {
  it("defaults to 7 days and ignores unknown values", () => {
    expect(parsePeriod(undefined).key).toBe("7j");
    expect(parsePeriod("1an").key).toBe("7j");
    expect(parsePeriod("tout").ms).toBeNull();
    expect(parsePeriod("24h").ms).toBe(86_400_000);
  });
});

describe("summarize", () => {
  it("keeps events and sessions apart and never adds sessions across modes", () => {
    const s = summarize([
      { type: null, mode: null, events: 9, sessions: 3 },
      { type: "PRODUCT_VIEW", mode: null, events: 5, sessions: 2 },
      { type: "PRODUCT_VIEW", mode: "ONLINE", events: 3, sessions: 2 },
      { type: "PRODUCT_VIEW", mode: "STORE", events: 2, sessions: 1 },
      { type: "QR_SCAN", mode: null, events: 4, sessions: 1 },
      { type: "QR_SCAN", mode: "STORE", events: 4, sessions: 1 },
    ]);
    expect(s.sessions).toBe(3);
    const views = s.metrics.find((m) => m.type === "PRODUCT_VIEW")!;
    // One device seen online then in store: 2 sessions in total, not 2 + 1.
    expect(views.total).toEqual({ events: 5, sessions: 2 });
    expect(views.online.sessions + views.store.sessions).toBe(3);
    expect(s.metrics.find((m) => m.type === "QR_SCAN")!.online).toEqual({ events: 0, sessions: 0 });
  });
  it("shows every metric at zero when nothing was recorded", () => {
    const s = summarize([]);
    expect(s.events).toBe(0);
    expect(s.metrics.map((m) => m.total.events)).toEqual(METRICS.map(() => 0));
  });
});

describe("top products", () => {
  it("pivots by product and ranks by views and scans", () => {
    const rows = [
      { productId: "p1", title: "Frigo", sku: "BC-1", type: "PRODUCT_VIEW", events: 2 },
      { productId: "p1", title: "Frigo", sku: "BC-1", type: "ADD_TO_CART", events: 1 },
      { productId: "p2", title: "Miroir", sku: "BC-2", type: "QR_SCAN", events: 4 },
      { productId: "p3", title: "Vase", sku: "BC-3", type: "COMPARE", events: 1 },
    ];
    expect(topProducts(rows).map((p) => [p.sku, p.views, p.scans, p.compares, p.carts])).toEqual([
      ["BC-2", 0, 4, 0, 0],
      ["BC-1", 2, 0, 0, 1],
      ["BC-3", 0, 0, 1, 0],
    ]);
    expect(topProducts(rows, 1)).toHaveLength(1);
  });
});
