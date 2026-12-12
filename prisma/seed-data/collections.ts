import type { Project, Room } from "./products";

export interface SeedCollection {
  slug: Room | Project;
  kind: "ROOM" | "PROJECT";
  title: string;
  description: string;
  imageQuery: string;
}

export const collections: SeedCollection[] = [
  { slug: "salon", kind: "ROOM", title: "Salon", description: "Miroirs, tables, luminaires et textiles pour un salon accueillant.", imageQuery: "bright living room sofa natural light" },
  { slug: "cuisine", kind: "ROOM", title: "Cuisine", description: "Électroménager, évier, robinetterie et rangement pour cuisiner à l'aise.", imageQuery: "modern bright kitchen interior" },
  { slug: "salle-de-bain", kind: "ROOM", title: "Salle de bain", description: "Meubles vasques, douches et miroirs pour une salle de bain apaisante.", imageQuery: "modern bathroom interior natural light" },
  { slug: "chambre", kind: "ROOM", title: "Chambre", description: "Lumière douce, miroirs et rangements pour bien se reposer.", imageQuery: "calm bedroom interior linen" },
  { slug: "terrasse-jardin", kind: "ROOM", title: "Terrasse & jardin", description: "Salons d'extérieur, ombrage, barbecue et spa pour vivre dehors.", imageQuery: "terrace outdoor furniture sunny" },
  { slug: "equiper-ma-cuisine", kind: "PROJECT", title: "Équiper ma cuisine", description: "Du réfrigérateur à l'évier, tout ce qu'il faut pour une cuisine complète, à comparer en un coup d'œil.", imageQuery: "kitchen appliances modern home" },
  { slug: "renover-ma-salle-de-bain", kind: "PROJECT", title: "Rénover ma salle de bain", description: "Meuble vasque, colonne de douche, miroir LED et chauffe-eau qui vont bien ensemble.", imageQuery: "bathroom renovation vanity mirror" },
  { slug: "decorer-mon-salon", kind: "PROJECT", title: "Décorer mon salon", description: "Quelques pièces bien choisies pour transformer un salon sans tout changer.", imageQuery: "living room decor mirror plants" },
  { slug: "amenager-ma-terrasse", kind: "PROJECT", title: "Aménager ma terrasse", description: "Mobilier, ombrage, éclairage et verdure pour profiter de la terrasse toute l'année.", imageQuery: "terrace lounge parasol plants" },
];
