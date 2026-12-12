import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { ADMIN_SESSION_SECONDS, MIN_SECRET_LENGTH, createToken, passwordFingerprint, readToken } from "./token";

/** Also read by src/proxy.ts. */
export const ADMIN_COOKIE = "bc_admin";

/** Null when the admin is not configured (missing or short secret): every admin access is then refused. */
export function sessionSecret() {
  const s = process.env.ADMIN_SESSION_SECRET ?? "";
  return s.length >= MIN_SECRET_LENGTH ? s : null;
}

export interface Admin {
  id: string;
  name: string;
  email: string;
}

/** The signed-in admin, re-checked against the database on every call (deleted admin or new password → null). */
export async function currentAdmin(): Promise<Admin | null> {
  const secret = sessionSecret();
  if (!secret) return null;
  const token = (await cookies()).get(ADMIN_COOKIE)?.value;
  await io(); // the expiry check reads the clock: request time only
  const payload = readToken(token, secret);
  if (!payload) return null;
  const admin = await prisma.adminUser.findUnique({ where: { id: payload.sub } });
  if (!admin || passwordFingerprint(admin.passwordHash, secret) !== payload.pwd) return null;
  return { id: admin.id, name: admin.name, email: admin.email };
}

/** Pages: the admin, or the login page. */
export async function requireAdmin(from = "/admin"): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect(`/admin/login?suite=${encodeURIComponent(from)}`);
  return admin;
}

/** Message for a write refused because the session ended (actions return it; nothing is written). */
export const SESSION_EXPIRED = "Votre session a expiré : reconnectez-vous dans un autre onglet, puis enregistrez à nouveau. Rien n'a été modifié.";

/** Server actions without a visible answer: back to the login page, then to `from`. */
export async function requireAdminForAction(from: string): Promise<Admin> {
  const admin = await currentAdmin();
  if (!admin) redirect(`/admin/login?suite=${encodeURIComponent(from)}`);
  return admin;
}

export async function startSession(adminId: string, passwordHash: string) {
  const secret = sessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET manquant");
  (await cookies()).set(ADMIN_COOKIE, createToken(adminId, passwordHash, secret), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/admin",
    maxAge: ADMIN_SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete({ name: ADMIN_COOKIE, path: "/admin" });
}
