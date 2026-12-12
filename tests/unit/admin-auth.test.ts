import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/admin/password";
import { ADMIN_SESSION_SECONDS, createToken, readToken } from "@/lib/admin/token";
import { parseAmountToMinor } from "@/lib/money";

const SECRET = "x".repeat(40);

describe("admin passwords", () => {
  it("verifies the right password only", async () => {
    const stored = await hashPassword("correct horse battery");
    expect(stored).toMatch(/^scrypt\$32768\$8\$1\$/);
    expect(await verifyPassword("correct horse battery", stored)).toBe(true);
    expect(await verifyPassword("correct horse batterY", stored)).toBe(false);
    expect(await verifyPassword("x", "not-a-hash")).toBe(false);
  });
  it("salts every hash", async () => {
    expect(await hashPassword("same password")).not.toBe(await hashPassword("same password"));
  });
});

describe("admin session tokens", () => {
  const now = Date.UTC(2026, 11, 12, 12);
  it("round-trips and expires", () => {
    const t = createToken("adm_demo", "hash-1", SECRET, now);
    expect(readToken(t, SECRET, now)?.sub).toBe("adm_demo");
    expect(readToken(t, SECRET, now + ADMIN_SESSION_SECONDS * 1000 + 1)).toBeNull();
  });
  it("rejects tampering, another secret and malformed tokens", () => {
    const t = createToken("adm_demo", "hash-1", SECRET, now);
    const [data, sig] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "adm_other", exp: 9e9, pwd: "x" })).toString("base64url");
    expect(readToken(`${forged}.${sig}`, SECRET, now)).toBeNull();
    expect(readToken(t, "y".repeat(40), now)).toBeNull();
    for (const bad of [undefined, "", data, `${t}.x`, "a.b"]) expect(readToken(bad, SECRET, now)).toBeNull();
  });
  it("binds the session to the password hash", () => {
    const a = readToken(createToken("adm_demo", "hash-1", SECRET, now), SECRET, now)!;
    const b = readToken(createToken("adm_demo", "hash-2", SECRET, now), SECRET, now)!;
    expect(a.pwd).not.toBe(b.pwd);
  });
});

describe("parseAmountToMinor", () => {
  it("reads typed amounts into centimes", () => {
    expect(parseAmountToMinor("8990")).toBe(899_000);
    expect(parseAmountToMinor("8 990,5")).toBe(899_050);
    expect(parseAmountToMinor("8 990.05 DH")).toBe(899_005);
    expect(parseAmountToMinor("0,10")).toBe(10);
    // fr-MA groups thousands with a dot: never read "8.990" as 8,99 DH.
    expect(parseAmountToMinor("8.990")).toBe(899_000);
    expect(parseAmountToMinor("1.250.000")).toBe(125_000_000);
    expect(parseAmountToMinor("8.990,50")).toBe(899_050);
    expect(parseAmountToMinor("8.99")).toBe(899);
  });
  it("rejects what is not a positive amount", () => {
    for (const bad of ["", "0", "-5", "1,250", "8.9900", "8,99,9", "1e5", "abc", "99999999999", "1.25.000"]) expect(parseAmountToMinor(bad), bad).toBeNull();
  });
});

describe("adminReturnPath", () => {
  it("returns to admin pages only", async () => {
    const { adminReturnPath } = await import("@/lib/admin/return-path");
    expect(adminReturnPath("/admin/products/p_bc0034")).toBe("/admin/products/p_bc0034");
    expect(adminReturnPath("/admin/products?q=frigo&statut=ACTIVE")).toBe("/admin/products?q=frigo&statut=ACTIVE");
    for (const bad of [undefined, "", "/", "/admin/login", "//evil.example/admin", "https://evil.example/admin", "/admin/../products", "/adminx", "/admin\\evil"])
      expect(adminReturnPath(bad), String(bad)).toBe("/admin/products");
  });
});
