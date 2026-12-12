/**
 * Admin session token, carried in an httpOnly cookie: `payload.signature`, HMAC-SHA256 with ADMIN_SESSION_SECRET.
 * The payload binds the session to the current password hash, so changing the password (or reseeding) ends
 * every open session. Stateless: logging out deletes the cookie on that device.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_SESSION_SECONDS = 8 * 60 * 60;
export const MIN_SECRET_LENGTH = 32;

interface Payload {
  sub: string;
  /** Expiry, seconds since epoch. */
  exp: number;
  /** Fingerprint of the password hash at login. */
  pwd: string;
}

const sign = (data: string, secret: string) => createHmac("sha256", secret).update(data).digest("base64url");
export const passwordFingerprint = (passwordHash: string, secret: string) => sign(`pwd:${passwordHash}`, secret).slice(0, 16);

export function createToken(adminId: string, passwordHash: string, secret: string, now = Date.now()) {
  const payload: Payload = { sub: adminId, exp: Math.floor(now / 1000) + ADMIN_SESSION_SECONDS, pwd: passwordFingerprint(passwordHash, secret) };
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${data}.${sign(data, secret)}`;
}

/** The payload if the signature is valid and the session not expired; null otherwise. */
export function readToken(token: string | undefined, secret: string, now = Date.now()): Payload | null {
  if (!token || token.length > 1000) return null;
  const [data, signature, extra] = token.split(".");
  if (!data || !signature || extra !== undefined) return null;
  const expected = Buffer.from(sign(data, secret));
  const given = Buffer.from(signature);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString()) as Partial<Payload>;
    if (typeof p.sub !== "string" || typeof p.exp !== "number" || typeof p.pwd !== "string") return null;
    return p.exp * 1000 > now ? (p as Payload) : null;
  } catch {
    return null;
  }
}
