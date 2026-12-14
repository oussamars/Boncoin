# Boncoin du Bricolage · Maison (démo)

Maquette fonctionnelle pour Boncoin du Bricolage (Tassila, Agadir). Une seule application et un seul catalogue servent
deux situations d'achat :

- la **boutique en ligne** ;
- le **mode magasin** : le client scanne l'étiquette QR d'un produit en rayon, et la fiche du même produit s'ouvre (`/q/CODE`).

> **Démonstration.** Les produits, prix, stocks et marques sont fictifs (`isDemo`), et l'interface l'indique
> (« Produit de démonstration », « Photo d'illustration »). Aucun avis, aucune note, aucune statistique inventée.
> Aucune donnée n'est envoyée à la boutique Shopify réelle, et aucun vrai contact de l'entreprise n'est sollicité.

## Démarrer

Prérequis : Node 20+, Docker.

```bash
cp .env.example .env          # renseigner ADMIN_SESSION_SECRET et ADMIN_PASSWORD (voir le fichier)
docker compose up -d          # PostgreSQL 17 sur localhost:5433
npm install                   # génère aussi le client Prisma
npm run db:migrate
npm run db:seed               # 80 produits de démonstration, 81 étiquettes QR, compte admin
npm run dev                   # http://localhost:3000
```

**Accès admin** (`/admin`) : l'adresse `ADMIN_EMAIL` et le mot de passe `ADMIN_PASSWORD` de votre `.env`. Aucun mot de passe
n'est écrit dans le code ; sans `ADMIN_PASSWORD`, le seed ne crée pas de compte.

**Assistant** : sans clé, il répond en « Mode démo » (règles, sans IA). Avec `GEMINI_API_KEY`, il répond avec Gemini et
repasse en mode démo si l'IA ne répond pas de façon fiable. `ASSISTANT_MODE=demo` force le mode démo.

**Diagnostic** (`/admin/diagnostic`) : mode de l'assistant, présence de la clé (jamais sa valeur), test de Gemini, commit et
région du déploiement, chiffrement de la base. Chaque question à l'assistant écrit une ligne `[assistant] …` dans les journaux du
serveur, sans le texte de la question.

`npm run db:seed` remet le catalogue de démonstration à zéro : commandes, statistiques et modifications admin sont effacées.
Redémarrez ensuite un serveur `next start` déjà lancé.

## Vérifier

```bash
npm run lint && npm run typecheck && npm test   # unitaires (Vitest)
npm run test:e2e                                # Playwright contre le serveur de dev (retour rapide)
npm run test:e2e:prod                           # build + next start sur :3100 : la référence
```

Les tests d'administration demandent `ADMIN_PASSWORD` dans l'environnement. Ceux de l'assistant tournent en mode démo.
Les tests Gemini en direct sont facultatifs : `ASSISTANT_MODE=ia E2E_PROD=1 npx playwright test assistant-ia --project=desktop`.
Le journal des preuves (commandes lancées, résultats, revues) est dans `IMPLEMENTATION_PLAN.md`.

## Ce que fait la démo

| Parcours | Où |
|---|---|
| Accueil maison et déco, rayons, pièces, nouveautés, promotions | `/`, `/categories/…`, `/pieces`, `/nouveautes`, `/promotions` |
| Recherche tolérante : fautes de frappe, accents, darija et arabe (« thlaja », « mraya », « ثلاجة »), référence, budget (« frigo moins de 6000 dh »), capacité | barre de recherche, `/search` |
| Filtres (prix, disponibilité, marque, capacité, classe énergie…), tri, suggestions au clavier | `/search`, rayons |
| Fiche produit : variantes, prix en DH, stock, caractéristiques expliquées, produits complémentaires, similaires et « un cran au-dessus » | `/products/…` |
| Comparateur de 2 à 4 produits, différences mises en évidence et écarts de prix calculés | `/compare` |
| Favoris et panier sur l'appareil, prix et stock recalculés par le serveur | `/favorites`, `/cart` |
| Commande de démonstration : retrait ou livraison, référence `DEMO-…`, aucun paiement ni envoi | `/checkout`, `/order/…` |
| Étiquettes QR → fiche en mode magasin (bandeau, zone indicative, assistant mis en avant), scanner par caméra ou par référence | `/q/CODE`, `/scanner` |
| « Demander un vendeur » en mode magasin : confirmation explicite, file de démonstration (personne n'est prévenu), sans donnée personnelle | fiche en mode magasin, `/admin/demandes` |
| Assistant contextuel (français, darija, arabe) sur les fiches et la recherche, réponses tirées du catalogue | fiche produit, `/search` |
| Admin : produits (prix, prix barré, stock par magasin, statut), étiquettes QR (créer, réaffecter, désactiver, PNG/SVG, planche à imprimer, alerte si l'adresse imprimée est locale), demandes de vendeur, commandes de démonstration (recherche par référence, nom ou téléphone, détail des articles et coordonnées), statistiques réelles et anonymes | `/admin`, `/admin/commandes` |
| Crédits photo et licences | `/credits` |

## Règles de la démo

- Les montants sont en centimes entiers (MAD) et formatés par `formatPrice()`. Le serveur fait foi pour les prix et le stock.
- Le mode magasin ne sert qu'à l'affichage : jamais pour une autorisation ni un prix.
- Les scans et les événements sont anonymes : ni adresse IP, ni empreinte d'appareil ; la session anonyme dure 30 minutes.
- Les questions posées à l'assistant ne sont pas enregistrées (seuls l'intention et le mode sont comptés).
- Les zones en magasin sont marquées « indicatives » tant qu'elles ne sont pas vérifiées. Les photos montrent un type de produit
  (Unsplash, créditées) ; sans photo convenable, un emplacement neutre est affiché plutôt qu'une image trompeuse.

## Limites connues

- **Une seule instance** : la limitation de débit (`src/lib/rate-limit.ts`) est en mémoire ; sur plusieurs instances, il faut
  un magasin partagé (Redis, Upstash…).
- **Produit inconnu** : la page « introuvable » est servie avec le statut 200 et `noindex` (comportement documenté de Next.js
  avec Cache Components). Un vrai 404 demanderait une requête en base dans le proxy à chaque fiche.
- **Assistant IA** : sur le quota gratuit de Gemini, Google peut limiter les appels (l'assistant repasse alors en mode démo)
  et utiliser les questions pour améliorer ses produits. Une clé payante évite les deux.
- **Photos** : 10 produits sur 80 n'ont pas de photo (aucune photo libre du bon type, sans marque visible).
- **Arabe** : préparé, pas encore activé. Les questions en arabe sont comprises par l'assistant. Le cadre du site (en-tête, menus,
  bandeaux) a un dictionnaire français/arabe (`src/lib/i18n/`, traduction à faire relire par un locuteur natif). La mise en page
  utilise des propriétés logiques (start/end) et se retourne sans défaut en `dir="rtl"`, ce que vérifie `tests/e2e/rtl.spec.ts`.
  Pour activer l'arabe, il restera à choisir la langue par URL (`/ar/…`) ou par réglage, à traduire les pages et les fiches, puis à
  passer `lang`/`dir` selon la langue.
- Hors périmètre de la démo : paiement réel, livraison, ERP/POS, fidélité, positionnement en magasin, applications natives.

## Brancher les vrais systèmes plus tard

Tout l'accès au catalogue passe par `src/lib/catalog/` (interface de dépôt + implémentation Prisma + requêtes en cache).
Pour Shopify ou un ERP, il suffit d'écrire une autre implémentation de ce dépôt (produits, variantes, stock par magasin)
sans toucher aux pages. Les identifiants de démonstration sont stables (`p_bc0034`, `v_bc0034_std`) et les étiquettes QR
pointent vers un code, pas vers une URL : le changement de source ne casse pas les étiquettes imprimées.
Les commandes de démonstration (`src/lib/orders/`) deviendraient un brouillon de commande Shopify ou une réservation en magasin.

## Documents

| Fichier | Rôle |
|---|---|
| `BONCOIN_PROJECT_BRIEF_V2.md` | Périmètre de référence |
| `IMPLEMENTATION_PLAN.md` | Tranches, statut et journal des preuves |
| `docs/PRESENTATION.md` | Déroulé de la présentation à la direction |
| `docs/GUIDE_DEPLOYMENT.md` | Guide pas à pas pour le propriétaire : mise en ligne (Vercel + Neon) et test des étiquettes sur téléphone |
| `DESIGN_SYSTEM.md` | Identité visuelle et règles d'interface |
| `docs/adr/` | Décisions d'architecture (stack, recherche, images, assistant) |
| `CLAUDE.md` | Règles pour l'agent de développement |

## Photos

`scripts/images/` :

1. `search.ts` : recherche via l'API Unsplash officielle ;
2. `contact-sheet.ts` : planches contact ;
3. `selections.ts` : choix manuels, avec les raisons des refus ;
4. `apply.ts` : écrit `prisma/seed-data/images.json` avec la provenance de chaque photo ;
5. `track-downloads.ts` : signale à Unsplash chaque photo utilisée, comme l'exigent ses règles. Le journal est dans `download-log.json`.
