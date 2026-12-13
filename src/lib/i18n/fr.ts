/**
 * French strings of the site frame (header, menus, banners). The source of truth: `ar.ts` must provide the same keys
 * (checked by TypeScript and by a unit test). Pages and product data stay in French for the demo (brief: full
 * multilingual translation is not required yet).
 */
export const fr = {
  chrome: {
    skipLink: "Aller au contenu",
    demoStrip: {
      label: "Démonstration et magasin",
      title: "Démonstration",
      detail: " : produits, prix et stocks fictifs",
      storeLink: "Magasin à Tassila, Agadir",
    },
    editorial: { rooms: "Par pièce", news: "Nouveautés", promotions: "Promotions" },
    categoriesNav: "Rayons",
    actions: { label: "Compte et panier", store: "Magasin", favorites: "Favoris", favoritesCount: "favoris", cart: "Panier", cartCount: "articles" },
    bottomNav: { label: "Navigation principale", home: "Accueil", categories: "Catégories", scanner: "Scanner", favorites: "Favoris", cart: "Panier" },
    storeBanner: {
      label: "Mode magasin",
      title: "Mode magasin",
      detail: " · comparaisons et explications mises en avant",
      leaveShort: "Passer en ligne",
      leave: "Passer en mode en ligne",
    },
  },
};

export type Dictionary = typeof fr;
