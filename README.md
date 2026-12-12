# Boncoin du Bricolage · Maison (démo)

Maquette fonctionnelle d'une boutique en ligne **et** d'un assistant en magasin (QR codes) pour Boncoin du Bricolage,
Tassila, Agadir. Une seule application, un seul catalogue.

> **Démonstration.** Les produits, prix, stocks et marques sont fictifs (`isDemo`), et l'interface l'indique.
> Les photos sont des images d'illustration Unsplash, créditées sur `/credits`. Aucune donnée n'est envoyée à la boutique Shopify réelle.

## Démarrer

Prérequis : Node 20+, Docker.

```bash
cp .env.example .env          # puis renseigner UNSPLASH_ACCESS_KEY si vous relancez la recherche de photos
docker compose up -d          # PostgreSQL 17 sur localhost:5433
npm install                   # génère aussi le client Prisma
npm run db:migrate
npm run db:seed               # 80 produits de démonstration
npm run dev                   # http://localhost:3000
```

## Vérifier

```bash
npm run lint && npm run typecheck && npm test   # unitaires (Vitest)
npm run test:e2e                                # Playwright, desktop + mobile (lance le serveur si besoin)
npm run build                                   # build de production
```

## Ce qui marche aujourd'hui (phase 1)

- Accueil, rayons et sous-rayons, pièces et projets, nouveautés, promotions.
- Fiches produit : galerie, variantes, prix en DH, stock, caractéristiques expliquées, produits complémentaires, similaires et « un cran au-dessus ».
- Recherche de base avec quelques synonymes (frigo, mraya, jacuzzi, air fryer, machine à laver).
- Favoris et panier enregistrés sur l'appareil ; le panier est recalculé par le serveur. La commande est désactivée, avec l'explication affichée.
- Page magasin (adresse et téléphones vérifiés seulement), ouverture d'une fiche par sa référence, crédits photos, pages 404 et erreur.

La suite (recherche avancée, filtres, comparateur, QR et mode magasin, assistant IA, commande de démonstration, admin) est décrite dans
`IMPLEMENTATION_PLAN.md`.

## Documents

| Fichier | Rôle |
|---|---|
| `BONCOIN_PROJECT_BRIEF_V2.md` | Périmètre de référence |
| `IMPLEMENTATION_PLAN.md` | Phases, statut et journal des preuves |
| `DESIGN_SYSTEM.md` | Identité visuelle et règles d'interface |
| `docs/adr/` | Décisions d'architecture (stack, recherche, images) |
| `CLAUDE.md` | Règles pour l'agent de développement |

## Photos

`scripts/images/` : recherche via l'API Unsplash officielle (`search.ts`), planches contact (`contact-sheet.ts`),
choix manuels (`selections.ts`), puis `apply.ts` écrit `prisma/seed-data/images.json` avec la provenance de chaque photo.
