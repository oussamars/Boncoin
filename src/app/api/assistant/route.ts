import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answerDemo } from "@/lib/assistant/demo";
import { answerWithGemini, DEFAULT_GEMINI_MODEL } from "@/lib/assistant/gemini";
import { assistantStatus } from "@/lib/assistant/mode";
import type { AssistantAnswer } from "@/lib/assistant/types";
import { loadContext } from "@/lib/assistant/context";
import { QUESTION_MAX } from "@/lib/assistant/types";
import { recordEvent } from "@/lib/events";
import { idSchema } from "@/lib/ids";
import { UUID } from "@/lib/qr/open-label";
import { limitGlobal, limitRequest, tooManyRequests } from "@/lib/rate-limit";
import { eventMode, SESSION_COOKIE, sessionCookie, STORE_COOKIE } from "@/lib/store-mode";

const bodySchema = z.object({
  question: z.string().trim().min(2).max(QUESTION_MAX),
  productId: idSchema.nullish(),
  query: z.string().trim().max(100).nullish(),
  filtered: z.boolean().optional(),
});

/**
 * POST /api/assistant: answers a shopper's question from catalogue data. The question is not stored; only an
 * anonymous ASSISTANT_QUESTION event (product, detected intent) is recorded.
 */
export async function POST(request: NextRequest) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return NextResponse.json({ error: "JSON attendu" }, { status: 415 });
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return NextResponse.json({ error: "Origine refusée" }, { status: 403 });
  const rate = limitRequest("assistant", request.headers);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSeconds);
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Question invalide" }, { status: 400 });
  const { question, productId, query, filtered } = parsed.data;

  const context = await loadContext(productId ?? null);
  const demo = () => answerDemo({ question, product: context.product, query: query ?? null, filtered: !!filtered, docs: context.docs, search: context.search });
  let answer: AssistantAnswer;
  let answeredBy = "demo";
  let detail = "";
  const started = performance.now();
  const status = assistantStatus();
  // Gemini is used within its own limits (per address, then for the whole server); beyond them, demo mode answers.
  const ia = status.mode === "ia";
  const iaAllowed = ia && limitRequest("assistantIa", request.headers).allowed && limitGlobal("assistantIaGlobal").allowed;
  if (ia && !iaAllowed) {
    answer = await demo();
    answer.paragraphs.unshift("L'assistant IA est très sollicité en ce moment : voici la réponse du mode démo.");
    answeredBy = "demo-fallback:busy";
  } else if (iaAllowed) {
    const outcome = await answerWithGemini({ question, product: context.product, query: query ?? null }, context, {
      apiKey: process.env.GEMINI_API_KEY!.trim(),
      model: status.model || DEFAULT_GEMINI_MODEL,
      signal: AbortSignal.timeout(15_000),
    }).catch((err: unknown) => ({ ok: false as const, reason: err instanceof Error && err.name === "TimeoutError" ? "timeout" : "error" }));
    if (outcome.ok) {
      answer = outcome.answer;
      answeredBy = "ia";
    } else {
      detail = "detail" in outcome ? (outcome.detail ?? "") : "";
      answer = await demo();
      answer.paragraphs.unshift("L'assistant IA n'a pas pu répondre de façon fiable : voici la réponse du mode démo.");
      answeredBy = `demo-fallback:${outcome.reason}`;
    }
  } else answer = await demo();

  // One line per question for production diagnosis: never the question, the key or personal data.
  const line = `[assistant] mode=${status.mode} key=${status.keyPresent ? "present" : "missing"} forced=${status.forced} gemini=${iaAllowed ? "called" : "skipped"} answeredBy=${answeredBy} ms=${Math.round(performance.now() - started)}${detail ? ` detail=${detail}` : ""}`;
  if (answeredBy.startsWith("demo-fallback")) console.warn(line);
  else console.info(line);

  const previous = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionId = previous && UUID.test(previous) ? previous : randomUUID();
  await recordEvent({
    type: "ASSISTANT_QUESTION",
    mode: await eventMode(request.cookies.get(STORE_COOKIE)?.value),
    productId: context.product?.id,
    sessionId,
    meta: { intent: answer.intent, answeredBy },
  });
  const res = NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, sessionId, sessionCookie);
  return res;
}
