/**
 * The TLS mode of a PostgreSQL connection string, for the admin diagnostic: only this parameter is read and returned,
 * never the URL (it holds the password).
 */
export type SslCheck =
  | { mode: string; ok: true; note: string }
  | { mode: string | null; ok: false; note: string };

export function sslModeOf(url: string | undefined): SslCheck {
  if (!url) return { mode: null, ok: false, note: "DATABASE_URL n'est pas défini." };
  let params: URLSearchParams;
  let host: string;
  try {
    const parsed = new URL(url);
    params = parsed.searchParams;
    host = parsed.hostname;
  } catch {
    return { mode: null, ok: false, note: "DATABASE_URL n'est pas une adresse valide." };
  }
  const mode = params.get("sslmode");
  const local = host === "localhost" || host === "127.0.0.1" || host === "db";
  if (!mode) return local ? { mode: "aucun", ok: true, note: "Base locale (Docker) : pas de TLS, normal en développement." } : { mode: null, ok: false, note: "Base distante sans sslmode : ajoutez sslmode=verify-full." };
  if (mode === "verify-full") return { mode, ok: true, note: "Certificat et nom du serveur vérifiés." };
  if (mode === "require" || mode === "prefer" || mode === "verify-ca")
    return { mode, ok: false, note: `sslmode=${mode} est ambigu (traité aujourd'hui comme verify-full, plus faible avec pg 9) : remplacez-le par sslmode=verify-full.` };
  return { mode, ok: false, note: `sslmode=${mode} ne vérifie pas le certificat : utilisez sslmode=verify-full.` };
}
