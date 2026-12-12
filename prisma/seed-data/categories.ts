/** Proposed taxonomy (brief §3): assumed breadth, NOT confirmed Boncoin inventory. */
import type { AttributeSetKey } from "../../src/lib/catalog/attributes";

export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  isPro?: boolean;
  children: { slug: string; name: string; attributeSet: AttributeSetKey }[];
}

export const categories: SeedCategory[] = [
  {
    slug: "decoration",
    name: "Décoration",
    description: "Miroirs, vases, tableaux, tapis et textiles pour donner du caractère à chaque pièce.",
    children: [
      { slug: "miroirs", name: "Miroirs", attributeSet: "mirror" },
      { slug: "vases-objets", name: "Vases et objets déco", attributeSet: "decor" },
      { slug: "tableaux", name: "Tableaux et art mural", attributeSet: "decor" },
      { slug: "plantes-artificielles", name: "Plantes artificielles", attributeSet: "decor" },
      { slug: "tapis", name: "Tapis", attributeSet: "textile" },
      { slug: "coussins-rideaux", name: "Coussins et rideaux", attributeSet: "textile" },
      { slug: "fontaines-senteurs", name: "Fontaines et senteurs", attributeSet: "decor" },
      { slug: "horloges", name: "Horloges", attributeSet: "decor" },
    ],
  },
  {
    slug: "maison-rangement",
    name: "Maison & rangement",
    description: "Petits meubles, assises et solutions de rangement pour une maison qui respire.",
    children: [
      { slug: "tables", name: "Tables basses et d'appoint", attributeSet: "furniture" },
      { slug: "consoles", name: "Consoles", attributeSet: "furniture" },
      { slug: "chaises", name: "Chaises et fauteuils", attributeSet: "furniture" },
      { slug: "etageres", name: "Étagères", attributeSet: "furniture" },
      { slug: "rangement", name: "Paniers et rangement", attributeSet: "furniture" },
      { slug: "dessertes", name: "Dessertes", attributeSet: "furniture" },
    ],
  },
  {
    slug: "cuisine",
    name: "Cuisine",
    description: "Éviers, robinets, cuisson et arts de la table pour une cuisine pratique et belle.",
    children: [
      { slug: "eviers", name: "Éviers", attributeSet: "sink" },
      { slug: "robinets-cuisine", name: "Robinets de cuisine", attributeSet: "faucet" },
      { slug: "cuisson", name: "Casseroles et poêles", attributeSet: "cookware" },
      { slug: "art-de-la-table", name: "Art de la table", attributeSet: "cookware" },
      { slug: "ustensiles-conservation", name: "Ustensiles et conservation", attributeSet: "cookware" },
    ],
  },
  {
    slug: "electromenager",
    name: "Électroménager",
    description: "Réfrigérateurs, lave-linge, fours et petit électroménager, comparés simplement.",
    children: [
      { slug: "refrigerateurs", name: "Réfrigérateurs", attributeSet: "fridge" },
      { slug: "lave-linge", name: "Lave-linge", attributeSet: "washer" },
      { slug: "lave-vaisselle", name: "Lave-vaisselle", attributeSet: "dishwasher" },
      { slug: "fours-micro-ondes", name: "Fours et micro-ondes", attributeSet: "cooking" },
      { slug: "friteuses-sans-huile", name: "Friteuses sans huile", attributeSet: "smallAppliance" },
      { slug: "petit-electromenager", name: "Petit électroménager", attributeSet: "smallAppliance" },
    ],
  },
  {
    slug: "salle-de-bain",
    name: "Salle de bain & bien-être",
    description: "Meubles vasques, douches, robinetterie, chauffe-eau et spas.",
    children: [
      { slug: "meubles-vasques", name: "Meubles vasques", attributeSet: "vanity" },
      { slug: "miroirs-salle-de-bain", name: "Miroirs de salle de bain", attributeSet: "mirror" },
      { slug: "douches", name: "Colonnes et douches", attributeSet: "faucet" },
      { slug: "robinetterie", name: "Robinetterie", attributeSet: "faucet" },
      { slug: "baignoires-spas", name: "Baignoires et jacuzzis", attributeSet: "wellness" },
      { slug: "chauffe-eau", name: "Chauffe-eau", attributeSet: "waterHeater" },
      { slug: "wc-accessoires", name: "WC et accessoires", attributeSet: "vanity" },
    ],
  },
  {
    slug: "luminaire",
    name: "Luminaire",
    description: "Suspensions, lampes et éclairage extérieur pour créer la bonne ambiance.",
    children: [
      { slug: "suspensions", name: "Suspensions", attributeSet: "lighting" },
      { slug: "lampes-lampadaires", name: "Lampes et lampadaires", attributeSet: "lighting" },
      { slug: "appliques", name: "Appliques", attributeSet: "lighting" },
      { slug: "eclairage-exterieur", name: "Éclairage extérieur", attributeSet: "lighting" },
      { slug: "led", name: "Rubans et ampoules LED", attributeSet: "lighting" },
    ],
  },
  {
    slug: "jardin-exterieur",
    name: "Jardin & extérieur",
    description: "Salons de jardin, parasols, barbecues et spas pour profiter du soleil d'Agadir.",
    children: [
      { slug: "salons-de-jardin", name: "Salons de jardin", attributeSet: "outdoor" },
      { slug: "parasols", name: "Parasols et ombrage", attributeSet: "outdoor" },
      { slug: "barbecues", name: "Barbecues", attributeSet: "outdoor" },
      { slug: "pots-jardinieres", name: "Pots et jardinières", attributeSet: "outdoor" },
      { slug: "spas-exterieurs", name: "Spas extérieurs", attributeSet: "wellness" },
      { slug: "arrosage-gazon", name: "Arrosage et gazon", attributeSet: "outdoor" },
    ],
  },
  {
    slug: "bricolage",
    name: "Bricolage",
    description: "Outillage électroportatif, outils à main et peinture, pour les particuliers comme pour les pros.",
    isPro: true,
    children: [
      { slug: "electroportatif", name: "Outillage électroportatif", attributeSet: "tool" },
      { slug: "outillage-a-main", name: "Outillage à main", attributeSet: "tool" },
      { slug: "soudure", name: "Soudure", attributeSet: "tool" },
      { slug: "peinture", name: "Peinture", attributeSet: "paint" },
    ],
  },
];
