"use server";
import { connection } from "next/server";
import { headers } from "next/headers";
import { pingGemini, type PingResult } from "@/lib/assistant/gemini";
import { assistantStatus } from "@/lib/assistant/mode";
import { currentAdmin, SESSION_EXPIRED } from "@/lib/admin/session";
import { limitGlobal, limitRequest } from "@/lib/rate-limit";

export type PingState = { done: false; error: string | null } | ({ done: true; error: null; model: string } & PingResult);

/** "Tester Gemini": one minimal call with the server's own key and model. Shows statuses only, never the key. */
export async function testGemini(): Promise<PingState> {
  if (!(await currentAdmin())) return { done: false, error: SESSION_EXPIRED };
  // Its own small budget, and the assistant's server-wide one: tests must not use up the quota shoppers depend on.
  if (!limitRequest("geminiTest", await headers()).allowed || !limitGlobal("assistantIaGlobal").allowed)
    return { done: false, error: "Trop de tests d'affilée : réessayez dans une minute." };
  await connection();
  const status = assistantStatus();
  if (!status.keyPresent) return { done: false, error: "Aucune clé GEMINI_API_KEY n'est disponible pour ce déploiement : rien à tester." };
  const result = await pingGemini({ apiKey: process.env.GEMINI_API_KEY!.trim(), model: status.model, signal: AbortSignal.timeout(10_000) });
  return { done: true, error: null, model: status.model, ...result };
}
