import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";
import { idSchema } from "@/lib/ids";
import { MAX_FAVORITES } from "@/lib/limits";
import { limitRequest, tooManyRequests } from "@/lib/rate-limit";

const idsSchema = z.array(idSchema).max(MAX_FAVORITES);

/** GET /api/products?ids=a,b,c: product cards for favorites (read-only, server-authoritative data). */
export async function GET(request: Request) {
  const rate = limitRequest("productsRead", request.headers);
  if (!rate.allowed) return tooManyRequests(rate.retryAfterSeconds);
  const raw = new URL(request.url).searchParams.get("ids") ?? "";
  const parsed = idsSchema.safeParse(raw ? raw.split(",") : []);
  if (!parsed.success) return Response.json({ error: "Paramètre ids invalide" }, { status: 400 });
  const products = await prismaCatalog.listProductsByIds(parsed.data);
  return Response.json({ products }, { headers: { "Cache-Control": "no-store" } });
}
