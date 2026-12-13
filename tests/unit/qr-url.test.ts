import { afterEach, describe, expect, it, vi } from "vitest";
import { labelAddressProblem } from "@/lib/qr/url";

describe("labelAddressProblem", () => {
  afterEach(() => vi.unstubAllEnvs());
  const check = (env: string, url?: string) => {
    vi.stubEnv("NODE_ENV", env);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", url ?? "");
    if (url === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    return labelAddressProblem();
  };
  it("warns in production when labels would not open on a phone", () => {
    expect(check("production")).toContain("n'est pas défini");
    expect(check("production", "http://localhost:3100")).toContain("adresse locale");
    expect(check("production", "pas une url")).toContain("pas une adresse valide");
    expect(check("production", "http://[::1]:3000")).toContain("adresse locale");
    expect(check("production", "http://0.0.0.0:3000")).toContain("adresse locale");
  });
  it("is silent for a public address, and in development", () => {
    expect(check("production", "https://boncoin-demo.vercel.app")).toBeNull();
    expect(check("development", "http://localhost:3000")).toBeNull();
  });
});
