import "server-only";
import { DEFAULT_GEMINI_MODEL } from "./gemini";

export type ForcedMode = "absent" | "demo" | "ia" | "autre";

/**
 * What the server will do with the next question, safe to log or show to an admin: whether a key is present
 * (a boolean, never the key nor its length), the ASSISTANT_MODE switch and the model id.
 */
export function assistantStatus() {
  const raw = process.env.ASSISTANT_MODE;
  const forced: ForcedMode = !raw ? "absent" : raw === "demo" || raw === "ia" ? raw : "autre";
  const keyPresent = !!process.env.GEMINI_API_KEY?.trim();
  return {
    mode: forced === "demo" || !keyPresent ? ("demo" as const) : ("ia" as const),
    keyPresent,
    forced,
    model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL,
  };
}

/**
 * "ia" when a Gemini key is configured, unless ASSISTANT_MODE=demo forces the rule-based mode (tests, or to
 * present without network). The key is read on the server only and never sent to the browser.
 */
export function assistantMode(): "ia" | "demo" {
  return assistantStatus().mode;
}
