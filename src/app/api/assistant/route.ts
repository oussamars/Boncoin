import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answerDemo } from "@/lib/assistant/demo";
import { loadContext } from "@/lib/assistant/context";
import { QUESTION_MAX } from "@/lib/assistant/types";
import { recordEvent } from "@/lib/events";
import { idSchema } from "@/lib/ids";
import { UUID } from "@/lib/qr/open-label";
import { limitRequest, tooManyRequests } from "@/lib/rate-limit";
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
  const answer = await answerDemo({ question, product: context.product, query: query ?? null, filtered: !!filtered, docs: context.docs, search: context.search });

  const previous = request.cookies.get(SESSION_COOKIE)?.value;
  const sessionId = previous && UUID.test(previous) ? previous : randomUUID();
  await recordEvent({
    type: "ASSISTANT_QUESTION",
    mode: await eventMode(request.cookies.get(STORE_COOKIE)?.value),
    productId: context.product?.id,
    sessionId,
    meta: { intent: answer.intent, answeredBy: answer.mode },
  });
  const res = NextResponse.json(answer, { headers: { "Cache-Control": "no-store" } });
  res.cookies.set(SESSION_COOKIE, sessionId, sessionCookie);
  return res;
}
