# Design system — Boncoin Maison

Status: **v1 (Phase 1)**. Provisional until Boncoin approves brand assets. Produced with the Frontend Design and
UI/UX Pro Max skills; their output was treated as guidance and checked against the brief.

## 1. Direction

**"Le magasin bien rangé"**: a well-organised, bright home store. It should feel calm, precise and generous with the
product, with the confidence of a retailer that knows its aisles. It must not feel like a luxury boutique
(intimidating), a discount flyer (cluttered) or a SaaS app (cards, gradients, dashboards).

- **Product first.** Photography carries the colour; the interface is mostly warm white, ink and hairline rules.
- **Brand from the real logo.** The official logo (checked 2026-12-12 at boncoindubricolage.com, `logo_nc_png.svg`) is a
  navy diamond (`#173F91`) with yellow lettering (`#FCD30A`). We use those exact colours and borrow **the diamond**
  (*losange*) as our one signature graphic device. We do **not** reproduce the logo itself: a text wordmark stands in
  until Boncoin supplies approved files.
- **One bold element:** the *étiquette* (price/label system), described in §5. Everything else stays quiet.

### What the design skills proposed, and what we kept
| Proposal | Decision |
|---|---|
| UI/UX Pro Max: "Minimalism & Swiss" style, warm neutral surface, clear hierarchy, 150–300 ms hover transitions | **Kept**: matches the brief ("premium but accessible", subtle borders) |
| UI/UX Pro Max: warm grey `#78716C` primary + amber accent, Rubik/Nunito Sans | **Rejected**: the verified brand navy/yellow takes priority |
| UI/UX Pro Max: "scroll-triggered storytelling" page pattern | **Rejected**: a retail homepage must get people to categories and search quickly |
| Frontend Design: avoid cream background + serif display + terracotta, the SaaS card kit, all-caps eyebrows, `→` on every link, monospace labels | **Kept as hard rules** |

## 2. Colour tokens

Defined as Tailwind v4 `@theme` variables in `src/app/globals.css`. Components use tokens only.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `ink` | `#202124` | Body text, prices, icons | 15.3:1 on `paper` |
| `navy` | `#173F91` | Brand: header strip, primary buttons, links, focus ring | 9.3:1 on `paper`; white on navy 9.7:1 |
| `navy-deep` | `#0F2B66` | Hover/pressed navy, footer background | 12.8:1 |
| `yellow` | `#FCD30A` | **Fill only**: promo tag, store-mode badge, diamond mark. Text on it is always `ink` | ink on yellow 11.1:1 |
| `paper` | `#FAF9F6` | Page background (warm white) | — |
| `sand` | `#EDE8DF` | Product image backdrop, editorial bands, skeletons | — |
| `sand-deep` | `#E2DBCF` | Hover on sand, dividers on sand | — |
| `line` | `#DDD8CE` | Hairline borders, rules (decorative, not text) | — |
| `muted` | `#5B5E66` | Secondary text, specs | 6.2:1 on paper, 5.3:1 on sand |
| `success` | `#1E6B45` | "En stock" | 6.2:1 |
| `warning` | `#A6461A` | "Stock limité" | 5.7:1 |
| `danger` | `#B42318` | Errors, "Épuisé" | 6.2:1 |

Rules: yellow is **never** text on a light background (1.4:1). Colour is never the only signal: stock states always
pair text with an icon. No gradients, glassmorphism, neon or decorative shadows.

## 3. Typography

**Bricolage Grotesque** (Google Fonts, OFL, variable `opsz` 12–96, `wdth` 75–100, `wght` 200–800), self-hosted
through `next/font`. A single family: the optical-size axis gives a characterful display cut for headlines and a
quiet text cut for body. The name is a happy coincidence for a *bricolage* company, but it was chosen because it reads
warm and modern, its contrast holds up at small sizes, and it is not a default (Inter or Roboto) choice.
The brief suggests "a modern sans (e.g. Inter or Manrope)", and this stays within that intent.
Arabic (future RTL): **Noto Sans Arabic**, already wired as a fallback.

Scale (rem; mobile → desktop with `clamp`), based on a 1.25 ratio:

| Role | Size | Weight / settings | Line height |
|---|---|---|---|
| Display (hero) | 2.5 → 4.5 | 700, `opsz 96`, `wdth 88`, tracking −0.02em | 1.0 |
| H1 page title | 2 → 2.75 | 650, `opsz 72` | 1.1 |
| H2 section | 1.5 → 2 | 650, `opsz 48` | 1.15 |
| H3 card / block | 1.125 | 600 | 1.3 |
| Body | 1 (16px) | 400 | 1.55, max 72ch |
| Small / meta | 0.875 | 450 | 1.45 |
| Micro (tags) | 0.8125 | 550 | 1.3, never below 13px |
| Price | 1.25 / 2 (PDP) | 700, `tabular-nums` | 1 |

No all-caps labels and no single-word accent colouring in headlines. Sentence case everywhere.

## 4. Space, grid, shape

- Spacing on a 4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Container: max 1360px; gutters 16px (mobile), 24px (tablet), 40px (desktop).
- Grid: 4 columns mobile, 8 tablet, 12 desktop. Product grids: 2 columns from 360px, 3 from 768px, 4 from 1200px.
- Radius: `2px` tags, `4px` inputs/buttons, `6px` image frames, `10px` bottom sheets (`--radius-sheet`: the category menu and filters,
  top corners only). Nothing larger: no pill-shaped cards, no 24px radii. Round icon buttons over photos and count badges are circles.
  The only round elements are icon buttons (favorite) and the bottom-nav scan button.
- Elevation: none on cards. Overlays (drawers, menus, autocomplete) use one shadow token `shadow-pop`.
- Breakpoints: `sm 640`, `md 768`, `lg 1024`, `xl 1280`. Must look right at 360, 390, 768 and 1440.

## 5. Signature: *étiquette* and *losange*

The physical shop shelf label is the one strong idea, and it ties online and in-store together.
- **Price**: ink, bold, tabular. The amount is set large and the currency `DH` small, e.g. `4 990 DH`, formatted
  `fr-MA` with a narrow no-break space. When a discount is real, the old price is struck through in muted text and
  a yellow tag shows `−15 %`.
- **Losange** (diamond, rotated square, from the logo shape): a 10–14px yellow diamond marks (a) the wordmark,
  (b) store mode ("Mode magasin — Agadir"), (c) genuine promotions. It is never used as generic decoration.
- **Demo honesty tag**: products show a small outlined tag "Produit de démonstration"; photos are marked
  "Photo d'illustration" in the gallery with the Unsplash credit.

## 6. Components (v1)

- **Header (desktop)**: thin navy utility strip (store address and "Démo — catalogue fictif" label only) → row with
  wordmark, a **wide search field** (the most prominent control), Magasin / Favoris / Panier → category row with
  8 text links + "Par pièce" + "Nouveautés". Sticky header, hidden on scroll down and shown on scroll up (motion reduced to none when requested).
- **Header (mobile)**: wordmark + cart; full-width search directly below (always visible above the fold);
  category access via the bottom nav "Catégories" sheet (accordion).
- **Bottom nav (mobile)**: Accueil / Catégories / Scanner / Favoris / Panier, 56px tall, labels always visible,
  safe-area padding. Scanner sits in the centre in the brand navy.
- **Product card**: image on `sand` at 4:5 ratio; favourite (top-right) and compare (below it) as 44px round icons on the photo;
  below the image: title (2 lines max), then one spec line the title does not already say (e.g. "No Frost, Classe A+", commas, no "·"),
  then price, then stock line. No borders, no shadow, no ratings.
  Hover (pointer devices only): image shifts to `sand-deep`, title underlines.
- **Buttons**: primary = navy fill / white text; secondary = ink outline; quiet = text + underline on hover.
  44px minimum height, 4px radius, sentence-case verbs ("Ajouter au panier", "Comparer").
- **Tags**: 2px radius, 13px, 4px 8px padding. Variants: promo (yellow), store (yellow + losange), demo (outline), new (ink outline).
- **Count badges** (cart, favourites): navy with white figures and a paper ring. They are not yellow: yellow means a price, a discount or the store.

### Phone patterns (2026-12-15 redesign, Unslop audit)
- **Sticky action bar** (`StickyActionBar`): the page's main action, fixed above the bottom navigation while the original cannot be
  tapped (product page "Achat rapide", cart "Commander"). It is never shown twice, and it is a top-level landmark outside `<main>`.
- **Product card**: photo, title, one spec line the title does not already say (`cardSpec`), price, stock. Favourite and compare are
  44px round icons on the photo. No "brand · category" meta line.
- **Rails**: home sections scroll sideways below md (snap, no scrollbar) and become grids from md. Index pages keep grids.
- **Folds** (`<details>`): product specs past six rows, and the footer's "Rayons" and "Découvrir" on phones. They work without JavaScript.
- **One primary action per block**, with secondary actions side by side under it (product page: "Enregistrer" and "Comparer").
- **Stock line**: icon + text: "En stock" (success), "Plus que 3 en stock" (warning, threshold ≤ 3), "Épuisé" (danger).
  Demo stock is labelled as fictitious on the product page.
- **Category tile**: photo 1:1 (mobile) / 4:5 (desktop) with the name *below* the image (no text over photos).
- **Section header**: H2 left-aligned + optional "Tout voir" text link on the right. No eyebrow labels.

## 7. Imagery

- **Product photos**: Unsplash (Unsplash License), selected per product, with photographer credit stored in
  `ProductImage.provenance` and shown in the gallery. Always marked "Photo d'illustration": they show the *type*
  of product, not the exact demo item. Presented on a `sand` backdrop, `object-contain` where the shot is a cut-out
  and `object-cover` for lifestyle shots, but consistent within a grid (4:5 frame).
- **Editorial/lifestyle**: natural light, lived-in Moroccan-appropriate interiors, warm neutrals; no stereotyped motifs
  (no lanterns-and-tagine clichés). Used on the hero, rooms and projects.
- Never photos of competitors' products or Boncoin's real store unless supplied and approved.
- Served through `next/image` with explicit `sizes`, AVIF/WebP, lazy below the fold, priority for the hero/LCP image.

## 8. Motion

Purposeful only: drawer/sheet slide (200ms ease-out), autocomplete fade (120ms), added-to-cart confirmation,
favorite toggle (scale 1→1.15→1, 180ms). No scroll-triggered section entrances, parallax or auto-playing carousels.
`prefers-reduced-motion: reduce` disables transforms (opacity-only or instant).

## 9. Online vs. store mode

Same components and data. Store mode changes **emphasis**, not content:
| | Online | Store (`?mode=store`) |
|---|---|---|
| Top | Standard header | Yellow-diamond banner "Mode magasin — Agadir" + "Passer en mode en ligne" |
| Primary action | Ajouter au panier | Comparer / Poser une question (assistant); cart stays available as secondary |
| Emphasis | Delivery/pickup options, gallery | Specs explained in plain language, similar items in store, save/share for later |
| Indexing | Canonical URL | Same canonical URL (`mode` is not indexed) |

## 10. Accessibility checklist (every page)
Semantic landmarks · one H1 · labelled inputs (no placeholder-only labels) · visible `:focus-visible` ring (2px navy +
2px offset) · touch targets ≥ 44px · keyboard support for search listbox, drawers (focus trap + Escape) and the gallery ·
`alt` on product images ("{title} — photo d'illustration") · no horizontal scroll at 360px · reduced motion respected ·
`lang="fr"` · layout shift avoided with fixed aspect-ratio image frames.

## 11. Voice
French, *vous*, plain and specific: "Ajouter au panier", "Voir les 12 réfrigérateurs", "Aucun résultat pour « mraya »
— essayez « miroir »". Errors say what happened and what to do next, without apologising. No marketing superlatives and no
invented guarantees.
