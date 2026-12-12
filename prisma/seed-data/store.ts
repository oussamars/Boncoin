/**
 * Store data ONLY from verified public sources:
 * address and phones from https://boncoindubricolage.com/policies/terms-of-service (checked for the brief).
 * Opening hours and floor layout are NOT verified and therefore omitted.
 */
export const store = {
  slug: "agadir-tassila",
  name: "Boncoin du Bricolage — Agadir",
  address: "Zone Industrielle Tassila E22, Bd. Ibnou El Haitem",
  city: "Agadir",
  phones: ["05 28 33 62 63", "05 28 83 65 75"],
  verified: true,
};

/** Indicative zones per top-level category: DEMO ONLY, displayed as unverified. */
export const demoZones: Record<string, string> = {
  decoration: "Espace décoration",
  "maison-rangement": "Espace maison & rangement",
  cuisine: "Espace cuisine",
  electromenager: "Espace électroménager",
  "salle-de-bain": "Espace salle de bain",
  luminaire: "Espace luminaire",
  "jardin-exterieur": "Espace jardin & extérieur",
  bricolage: "Espace bricolage",
};
