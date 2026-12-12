import QRCode from "qrcode";
import { currentAdmin } from "@/lib/admin/session";
import { normalizeQrCode } from "@/lib/qr/code";
import { labelProduct } from "@/lib/qr/admin";
import { labelUrl } from "@/lib/qr/url";

/** Label image for print shops: SVG (vector) or PNG (1200 px). Admin only. */
export async function GET(_req: Request, ctx: RouteContext<"/admin/qr/[code]/[format]">) {
  if (!(await currentAdmin())) return new Response("Non autorisé", { status: 401, headers: { "Cache-Control": "no-store" } });
  const { code: raw, format } = await ctx.params;
  const code = normalizeQrCode(raw);
  if (!code || (format !== "svg" && format !== "png") || !(await labelProduct(code))) return new Response("Étiquette introuvable", { status: 404 });
  const options = { errorCorrectionLevel: "M" as const, margin: 2 };
  const headers = { "Cache-Control": "private, no-store", "Content-Disposition": `attachment; filename="etiquette-${code}.${format}"` };
  if (format === "svg") {
    const svg = await QRCode.toString(labelUrl(code), { ...options, type: "svg" });
    return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml; charset=utf-8" } });
  }
  const png = await QRCode.toBuffer(labelUrl(code), { ...options, type: "png", width: 1200 });
  return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
}
