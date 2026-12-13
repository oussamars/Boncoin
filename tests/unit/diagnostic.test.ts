import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { assistantStatus } = await import("@/lib/assistant/mode");
const { answerWithGemini, pingGemini, redactKey } = await import("@/lib/assistant/gemini");
const { sslModeOf } = await import("@/lib/db-ssl");

const KEY = "AIzaTEST-not-a-real-key-123";

describe("assistantStatus", () => {
  afterEach(() => vi.unstubAllEnvs());
  const env = (key: string | undefined, mode: string | undefined) => {
    vi.stubEnv("GEMINI_API_KEY", key ?? "");
    vi.stubEnv("ASSISTANT_MODE", mode ?? "");
    return assistantStatus();
  };
  it("uses Gemini only with a key and without ASSISTANT_MODE=demo", () => {
    expect(env(KEY, undefined)).toMatchObject({ mode: "ia", keyPresent: true, forced: "absent" });
    expect(env(undefined, undefined)).toMatchObject({ mode: "demo", keyPresent: false, forced: "absent" });
    expect(env("   ", undefined)).toMatchObject({ mode: "demo", keyPresent: false });
    expect(env(KEY, "demo")).toMatchObject({ mode: "demo", keyPresent: true, forced: "demo" });
    expect(env(KEY, "DEMO")).toMatchObject({ mode: "ia", forced: "autre" });
  });
  it("never exposes the key, only a boolean", () => {
    expect(JSON.stringify(env(KEY, undefined))).not.toContain(KEY);
  });
});

describe("sslModeOf", () => {
  it("reads only the sslmode and flags ambiguous or weak modes", () => {
    const neon = (mode: string) => `postgresql://user:s3cret@ep-x-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=${mode}&channel_binding=require`;
    expect(sslModeOf(neon("verify-full"))).toMatchObject({ mode: "verify-full", ok: true });
    expect(sslModeOf(neon("require"))).toMatchObject({ mode: "require", ok: false });
    expect(sslModeOf(neon("no-verify"))).toMatchObject({ mode: "no-verify", ok: false });
    expect(sslModeOf("postgresql://boncoin:x@localhost:5433/boncoin?schema=public")).toMatchObject({ mode: "aucun", ok: true });
    expect(sslModeOf("postgresql://u:p@db.example.com/x")).toMatchObject({ mode: null, ok: false });
    expect(sslModeOf(undefined)).toMatchObject({ ok: false });
    expect(JSON.stringify(sslModeOf(neon("require")))).not.toContain("s3cret");
  });
});

describe("pingGemini", () => {
  const reply = (status: number, body: object) => vi.fn(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  let t = 0;
  const now = () => (t += 100);
  it("reports success and Google's errors, never the key", async () => {
    expect(await pingGemini({ apiKey: KEY, model: "m", fetchImpl: reply(200, { candidates: [] }), now })).toMatchObject({ ok: true, status: 200, ms: 100 });
    const invalid = await pingGemini({ apiKey: KEY, model: "m", fetchImpl: reply(400, { error: { status: "INVALID_ARGUMENT", message: `API key not valid: ${KEY}` } }), now });
    expect(invalid).toMatchObject({ ok: false, status: 400, googleStatus: "INVALID_ARGUMENT" });
    expect(JSON.stringify(invalid)).not.toContain(KEY);
    expect(await pingGemini({ apiKey: KEY, model: "m", fetchImpl: reply(404, { error: { status: "NOT_FOUND", message: "models/m is not found" } }), now })).toMatchObject({ status: 404, googleStatus: "NOT_FOUND" });
    expect(await pingGemini({ apiKey: KEY, model: "m", fetchImpl: reply(429, { error: { status: "RESOURCE_EXHAUSTED", message: "quota" } }), now })).toMatchObject({ status: 429 });
    const down = vi.fn(async () => Promise.reject(new TypeError("fetch failed"))) as unknown as typeof fetch;
    expect(await pingGemini({ apiKey: KEY, model: "m", fetchImpl: down, now })).toMatchObject({ ok: false, status: 0, message: "Google injoignable depuis le serveur." });
  });
  it("removes the key from Google's errors kept for logs, in the assistant too", async () => {
    expect(redactKey(`bad key ${KEY}!`, KEY)).toBe("bad key [clé]!");
    const echo = reply(400, { error: { status: "INVALID_ARGUMENT", message: `API key not valid: ${KEY}` } });
    const out = await answerWithGemini({ question: "Bonjour", product: null, query: null }, { docs: [], search: async () => ({ hits: [], total: 0 }), productBySlug: async () => null }, { apiKey: KEY, fetchImpl: echo });
    expect(out).toMatchObject({ ok: false, reason: "http" });
    expect(JSON.stringify(out)).not.toContain(KEY);
    expect(JSON.stringify(out)).toContain("[clé]");
  });
  it("sends the key in a header, never in the URL", async () => {
    const spy = reply(200, {});
    await pingGemini({ apiKey: KEY, model: "gemini-3.5-flash-lite", fetchImpl: spy, now });
    const [url, init] = (spy as unknown as { mock: { calls: [string, RequestInit][] } }).mock.calls[0];
    expect(url).not.toContain(KEY);
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe(KEY);
  });
});
