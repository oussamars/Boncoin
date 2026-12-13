import "server-only";

/**
 * "ia" when a Gemini key is configured, unless ASSISTANT_MODE=demo forces the rule-based mode (tests, or to
 * present without network). The key is read on the server only and never sent to the browser.
 */
export function assistantMode(): "ia" | "demo" {
  return process.env.ASSISTANT_MODE === "demo" || !process.env.GEMINI_API_KEY ? "demo" : "ia";
}
