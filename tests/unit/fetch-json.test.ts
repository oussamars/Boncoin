import { describe, expect, it } from "vitest";
import { RequestError, requestErrorMessage } from "@/lib/client/fetch-json";

describe("requestErrorMessage", () => {
  it("explains rate limiting with the wait time", () => {
    expect(requestErrorMessage(new RequestError(429, 12), "calculer votre panier")).toBe(
      "Beaucoup de demandes en même temps. Réessayez dans 12 s.",
    );
    expect(requestErrorMessage(new RequestError(429, null), "x")).toMatch(/dans un instant/);
  });
  it("separates server errors from connection problems", () => {
    expect(requestErrorMessage(new RequestError(500, null), "charger vos favoris")).toBe(
      "Impossible de charger vos favoris pour le moment. Réessayez dans un instant.",
    );
    expect(requestErrorMessage(new TypeError("Failed to fetch"), "charger vos favoris")).toMatch(/Vérifiez votre connexion/);
  });
});
