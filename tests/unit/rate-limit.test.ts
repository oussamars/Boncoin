import { beforeEach, describe, expect, it } from "vitest";
import { checkRate, clientKey, resetRateLimits } from "@/lib/rate-limit";

const rule = { limit: 3, windowMs: 1000 };

describe("checkRate", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit, then refuses with a retry delay", () => {
    const t = 10_000;
    expect([1, 2, 3].map(() => checkRate("b", "k", rule, t).allowed)).toEqual([true, true, true]);
    const refused = checkRate("b", "k", rule, t + 400);
    expect(refused.allowed).toBe(false);
    expect(refused.retryAfterSeconds).toBe(1);
  });

  it("starts a new window after the reset time", () => {
    for (let i = 0; i < 4; i++) checkRate("b", "k", rule, 0);
    expect(checkRate("b", "k", rule, 1000).allowed).toBe(true);
  });

  it("keeps clients and buckets separate", () => {
    for (let i = 0; i < 4; i++) checkRate("b", "k1", rule, 0);
    expect(checkRate("b", "k2", rule, 0).allowed).toBe(true);
    expect(checkRate("other", "k1", rule, 0).allowed).toBe(true);
  });
});

describe("clientKey", () => {
  it("hashes the platform address and never returns it raw", () => {
    const key = clientKey(new Headers({ "x-real-ip": "203.0.113.7" }));
    expect(key).not.toContain("203");
    expect(key).not.toBe(clientKey(new Headers({ "x-real-ip": "203.0.113.8" })));
  });
  it("ignores the spoofable first forwarded hop", () => {
    const viaProxy = (spoofed: string) => clientKey(new Headers({ "x-forwarded-for": `${spoofed}, 198.51.100.4` }));
    expect(viaProxy("1.1.1.1")).toBe(viaProxy("2.2.2.2"));
    // x-real-ip wins over x-forwarded-for.
    expect(clientKey(new Headers({ "x-real-ip": "203.0.113.7", "x-forwarded-for": "9.9.9.9" }))).toBe(
      clientKey(new Headers({ "x-real-ip": "203.0.113.7" })),
    );
  });
});

describe("memory bound", () => {
  beforeEach(() => resetRateLimits());
  it("refuses new keys once the table is full of live windows", () => {
    const r = { limit: 5, windowMs: 60_000 };
    for (let i = 0; i < 10_000; i++) checkRate("b", `k${i}`, r, 0);
    expect(checkRate("b", "fresh", r, 1).allowed).toBe(false);
    expect(checkRate("b", "k1", r, 1).allowed).toBe(true); // known clients keep working
    expect(checkRate("b", "fresh", r, 60_001).allowed).toBe(true); // expired windows are swept
  });
});
