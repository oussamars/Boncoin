"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { dummyHash, verifyPassword } from "@/lib/admin/password";
import { endSession, sessionSecret, startSession } from "@/lib/admin/session";
import { prisma } from "@/lib/db";
import { limitRequest } from "@/lib/rate-limit";
import { adminReturnPath } from "@/lib/admin/return-path";

export type LoginState = { error: string | null; email: string };

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
  suite: z.string().max(300).optional(),
});

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").slice(0, 200);
  const rate = limitRequest("adminLogin", await headers());
  if (!rate.allowed) return { error: `Trop de tentatives. Réessayez dans ${rate.retryAfterSeconds} s.`, email };
  if (!sessionSecret()) return { error: "L'administration n'est pas configurée sur ce serveur (ADMIN_SESSION_SECRET manquant).", email };
  const parsed = loginSchema.safeParse({ email, password: formData.get("password"), suite: formData.get("suite") ?? undefined });
  if (!parsed.success) return { error: "Saisissez votre adresse e-mail et votre mot de passe.", email };

  const admin = await prisma.adminUser.findUnique({ where: { email: parsed.data.email } });
  // Same work whether the address exists or not: the answer does not reveal accounts.
  const ok = await verifyPassword(parsed.data.password, admin?.passwordHash ?? (await dummyHash()));
  if (!admin || !ok) return { error: "Adresse e-mail ou mot de passe incorrect.", email };

  await startSession(admin.id, admin.passwordHash);
  redirect(adminReturnPath(parsed.data.suite));
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}
