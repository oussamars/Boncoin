/** Small fetch wrapper for client views: typed JSON, and errors that keep the HTTP status and Retry-After. */
export class RequestError extends Error {
  constructor(
    readonly status: number,
    readonly retryAfterSeconds: number | null,
  ) {
    super(`HTTP ${status}`);
  }
}

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    const retry = Number(res.headers.get("retry-after"));
    throw new RequestError(res.status, Number.isFinite(retry) && retry > 0 ? retry : null);
  }
  return res.json() as Promise<T>;
}

export const isAbort = (err: unknown) => err instanceof Error && err.name === "AbortError";

/** Customer-facing French explanation for a failed request, with the next step. */
export function requestErrorMessage(err: unknown, action: string): string {
  if (err instanceof RequestError && err.status === 429) {
    const wait = err.retryAfterSeconds ? ` dans ${err.retryAfterSeconds} s` : " dans un instant";
    return `Beaucoup de demandes en même temps. Réessayez${wait}.`;
  }
  // French elision: "d'obtenir", "de calculer".
  const of = /^[aeiouéèêâîôûh]/i.test(action) ? `d'${action}` : `de ${action}`;
  if (err instanceof RequestError) return `Impossible ${of} pour le moment. Réessayez dans un instant.`;
  return `Impossible ${of}. Vérifiez votre connexion, puis réessayez.`;
}
