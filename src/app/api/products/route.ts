import { z } from "zod";
import { prismaCatalog } from "@/lib/catalog/repository";
import { MAX_FAVORITES } from "@/lib/limits";

const idsSchema = z.array(z.string().regex(/^[a-z0-9]{10,40}$/i)).max(MAX_FAVORITES);

/** GET /api/products?ids=a,b,c: product cards for favorites (read-only, server-authoritative data). */
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("ids") ?? "";
  const parsed = idsSchema.safeParse(raw ? raw.split(",") : []);
  if (!parsed.success) return Response.json({ error: "Paramètre ids invalide" }, { status: 400 });
  const products = await prismaCatalog.listProductsByIds(parsed.data);
  return Response.json({ products }, { headers: { "Cache-Control": "no-store" } });
}
