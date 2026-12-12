import { z } from "zod";
import { limitRequest, tooManyRequests } from "@/lib/rate-limit";
import { suggestCatalog } from "@/lib/search/server";

const querySchema = z.string().trim().min(2).max(100);

/** GET /api/search/suggest?q=fri: autocomplete for the header search (read-only catalog data). */
export async function GET(request: Request) {
  const rate = limitRequest("searchSuggest", request.headers);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSeconds);
  const parsed = querySchema.safeParse(new URL(request.url).searchParams.get("q") ?? "");
  if (!parsed.success) return Response.json({ error: "Saisissez au moins 2 caractères." }, { status: 400 });
  const suggestions = await suggestCatalog(parsed.data);
  // Short private cache: retyping the same letters is instant, and price edits show up within a minute.
  return Response.json(suggestions, { headers: { "Cache-Control": "private, max-age=60" } });
}
