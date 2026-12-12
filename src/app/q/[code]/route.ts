import { NextResponse, type NextRequest } from "next/server";
import { openLabel } from "@/lib/qr/open-label";
import { limitRequest } from "@/lib/rate-limit";
import { SESSION_COOKIE, sessionCookie, STORE_COOKIE, visitCookie } from "@/lib/store-mode";

/**
 * Printed label → product in store mode. Temporary redirect, never cached (a label can be remapped or retired),
 * to a same-origin path built from the database (no open redirect). The scan is recorded without IP or device
 * data: only an anonymous session id kept in a 2-hour cookie.
 */
export async function GET(request: NextRequest, ctx: RouteContext<"/q/[code]">) {
  const rate = limitRequest("qrScan", request.headers);
  if (!rate.allowed) {
    return new NextResponse(
      `<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width"><title>Patientez un instant</title><p style="font:18px/1.5 system-ui;margin:2rem">Trop de scans d'affilée depuis ce réseau. Patientez ${rate.retryAfterSeconds} secondes, puis scannez à nouveau l'étiquette.</p></html>`,
      { status: 429, headers: { "Content-Type": "text/html; charset=utf-8", "Retry-After": String(rate.retryAfterSeconds), "Cache-Control": "no-store" } },
    );
  }
  const outcome = await openLabel((await ctx.params).code, request.cookies.get(SESSION_COOKIE)?.value);
  // Relative Location: always this site, whatever Host header reached the server.
  const res = new NextResponse(null, { status: 307, headers: { Location: outcome.path, "Cache-Control": "no-store" } });
  if (outcome.ok) {
    res.cookies.set(SESSION_COOKIE, outcome.sessionId, sessionCookie);
    if (outcome.storeSlug) res.cookies.set(STORE_COOKIE, outcome.storeSlug, visitCookie);
  }
  return res;
}
