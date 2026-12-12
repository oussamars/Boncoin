import { NextResponse, type NextRequest } from "next/server";
import { MIN_SECRET_LENGTH, readToken } from "@/lib/admin/token";

const ADMIN_COOKIE = "bc_admin";

/**
 * First gate for /admin: no valid signed session → a real 307 to the login page before anything renders.
 * Pages and server actions still check the session against the database (deleted admin, changed password).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Server actions answer for themselves ("session expirée", typed values kept): a redirect would drop them silently.
  if (pathname === "/admin/login" || request.headers.has("next-action")) return NextResponse.next();
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";
  const valid = secret.length >= MIN_SECRET_LENGTH && readToken(request.cookies.get(ADMIN_COOKIE)?.value, secret);
  if (valid) return NextResponse.next();
  const login = new URL("/admin/login", request.url);
  if (pathname !== "/admin") login.searchParams.set("suite", pathname + search);
  return NextResponse.redirect(login, { status: 307, headers: { "Cache-Control": "no-store" } });
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
