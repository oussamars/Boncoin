# Implementation plan — Boncoin Maison MVP

Source of truth: `BONCOIN_PROJECT_BRIEF_V2.md`. Statuses: ☐ todo · ◐ in progress · ☑ done (with evidence).

## 0. Tooling setup (2026-12-12)

| Tool | Source | Scope | Status |
|---|---|---|---|
| frontend-design | `claude-plugins-official` (Anthropic) v1.1.1 | project | ☑ installed (`claude plugin install … -s project`) |
| playwright (MCP) | `claude-plugins-official` → `@playwright/mcp` | project | ☑ installed; active after session restart |
| context7 (MCP) | `claude-plugins-official` → hosted mcp.context7.com | project | ☑ installed; active after session restart |
| superpowers | `claude-plugins-official` → github.com/obra/superpowers @ `22f0b46` | project | ☑ installed; active after session restart |
| ui-ux-pro-max | github.com/nextlevelbuilder/ui-ux-pro-max-skill @ `d638695` (v2.15.0, MIT) | `.claude/skills/` | ☑ reviewed (local stdlib Python only, no network calls) and copied without test folders; `search.py` verified |
| react-best-practices | github.com/vercel-labs/agent-skills @ `18e8440` | `.claude/skills/` | ☑ copied (markdown rules only) |
| web-design-guidelines | github.com/vercel-labs/agent-skills @ `18e8440` | `.claude/skills/` | ☑ copied (markdown rules only) |
| hallmark (design redesign, 2026-12-15) | github.com/Nutlope/hallmark @ `04977e15f3df` (v2.0.0, MIT, Together AI) | `.claude/skills/` | ☑ reviewed and copied **without** `scripts/install.mjs`, `install-hook.mjs` and `lint-hook.mjs` (they write to `~/.claude` and add an edit hook). Local `sloplint.mjs` analysis only; `imagegen.mjs` (paid Together API) stays unused because no key is set |
| unslop (design redesign, 2026-12-15) | github.com/heydamir/unslop @ `896748a3220f` (CC BY 4.0, Damir Sokolovsky) | `.claude/skills/` | ☑ reviewed and copied with its LICENSE (attribution kept). Optional scripts: local Chrome snapshots and story videos only; paid image generation not used |
| astryx, 21st Magic MCP, hairline | Meta / 21st.dev / lucasmarkes | — | **Not installed (owner decision, 2026-12-15)**: Astryx is a StyleX React design system, so adopting it means rewriting every component; 21st Magic needs an account and paid generation, and sends code to 21st.dev; Hairline (illustrations) is not needed |
| code-review / code-simplifier plugins | — | — | **Skipped on purpose**: the built-in `/code-review` and `/simplify` skills cover them, and the brief asks to avoid duplicate tools |

Skills were copied after source review instead of running `npx skills add`, to avoid running a third-party installer
and to install only the three named skills. Playwright browsers for the test suite: `npx playwright install chromium`.

## Key decisions (details in `docs/adr/`)
1. **Single Next.js 16 app** (App Router, Cache Components) + Prisma 7 + PostgreSQL 17 via Docker. No extra services. (ADR-001)
2. **Catalog repository layer** (`src/lib/catalog`): pages never import Prisma directly, so the catalog can later be backed by Shopify/ERP. (ADR-001)
3. **Search = in-process TypeScript engine** over a cached catalog snapshot: normalisation, French/Darija synonyms, typo tolerance, budget/capacity parsing. Pure and unit tested; pg_trgm is the documented scale-up path. (ADR-002)
4. **Product photos from Unsplash API**, rendered from Unsplash's CDN with a custom loader (compliant with the API's hotlinking rule) and credited; marked "Photo d'illustration". (ADR-003)
5. **Stable QR codes**: short random codes (e.g. `K7M2QX`, deliberately unlike SKUs) map to product IDs, not slugs, and resolve server-side with temporary (307) redirects. (T5)
6. **Prisma 7 (stable) rather than Prisma 8**: Prisma 8 is still a release candidate.

---

7. **Hosting (decided 2026-12-12): Vercel + Neon Postgres** for the HTTPS preview (T11).
8. **AI (decided 2026-12-12):** grounded rule-based "Mode démo" first, then a Gemini adapter once `GEMINI_API_KEY` is provided (T9).
9. **Photos (decided 2026-12-12):** one more Unsplash pass; anything unsuitable keeps the honest placeholder (T10).

---

## Phase 1: Foundation, design system, catalog, homepage, navigation, product pages ☑

| # | Task | Status |
|---|---|---|
| 1.1 | Scaffold (Next 16.5, TS, Tailwind 4, ESLint), Docker Postgres, `.env.example`, scripts | ☑ |
| 1.2 | `CLAUDE.md`, `DESIGN_SYSTEM.md`, this plan, ADRs | ☑ |
| 1.3 | Prisma schema (brief §9 data model + collections), migration | ☑ migration `init` |
| 1.4 | Seed: 8 categories + subcategories, ~72 synthetic products (≈85 % home / 15 % DIY), variants, inventory, related items, rooms/projects, store | ☑ 80 products (12 DIY = 15 %), 55 categories, 9 collections, 143 relations; seed validates before writing |
| 1.5 | Image pipeline: Unsplash candidate search → visual curation → provenance in DB → credits page | ☑ 69/80 products + 9 collections + hero; 11 kept as honest placeholders (brand visible or wrong product type). Download-endpoint ping still to do (ADR-003) |
| 1.6 | Design tokens + base UI primitives (Button, Tag, Price, StockLine, Diamond, Container) | ☑ |
| 1.7 | Layout: header (search-led), category nav, mobile bottom nav + categories sheet, footer | ☑ |
| 1.8 | Homepage: hero, category tiles, nouveautés, par pièce, décoration, électroménager, projets, magasin | ☑ |
| 1.9 | Category listing `/categories/[slug]` (subcategory chips, sort, grid; filters arrive in Phase 2) | ☑ |
| 1.10 | Product page `/products/[slug]`: gallery, variants, price, stock, specs, related/complementary | ☑ |
| 1.11 | `/store` page (verified address/phones only), 404/error states, `/credits` | ☑ plus `/favorites`, `/cart` (server-priced, checkout disabled with reason), `/scanner` (reference lookup), basic `/search` with synonyms, `error.tsx` |
| 1.12 | Tests: unit (money, attributes), Playwright smoke (home → category → product), screenshots 360/390/768/1440 | ☑ 19 unit, 23 e2e (desktop + mobile) incl. crawl |

**Acceptance:** homepage, every category and every product render with no broken images or links (crawl test);
mobile/desktop screenshots reviewed; lint, typecheck and tests pass; every product visibly marked as a demo.

---

## Audit (2026-12-12, after Phase 1)
Verified: lint, typecheck, 19 unit tests, 23 e2e, production build, visual review. Found and scheduled in T0:
spec numbers ≥ 1000 shown as "1.700 W"; `/favicon.ico` 404; random IDs on every reseed (favorites/cart/QR need stable IDs);
editorial nav links hidden at 1024–1279 px; category/collection H1 not in the static shell; no rate limiting.
Still open from Phase 1: soft 404 (T5), Unsplash download tracking and 11 missing photos (T10).
Not started: compare, QR/store mode, admin, checkout, analytics, assistant, deployment, FR/AR dictionary + RTL prep.

## Tranches (all completed 2026-12-14; open items are under "Technical debt and optional improvements" at the end)
Each tranche ends with lint, typecheck, unit + e2e tests, screenshots 360/390/768/1440 (Playwright), `/code-review`,
an evidence-log entry, and a commit block for the user.

| # | Tranche | Key acceptance | Status |
|---|---|---|---|
| T0 | Foundation fixes + test harness: number format, app icon, stable seed IDs, nav 1024–1279, static H1 if possible, rate limiting (`proxy.ts`), axe a11y checks, web-design-guidelines + react-best-practices reviews, e2e for sort/variants/gallery/sheet | no console errors, 0 serious axe violations, IDs stable across reseeds, nav complete 1024–1600 | ☑ 2026-12-12 |
| T1 | Search engine core: index, FR/Darija/Arabic dictionary, fuzzy (Damerau-Levenshtein), SKU, budget/capacity parser, ranking | all brief §6 examples correct, no hallucinated matches, p95 < 300 ms measured | ☑ 2026-12-12 |
| T2 | Results + facets on search and category pages: URL state, category-specific filters, mobile drawer, active chips (incl. parsed budget), clear-all, no-results guidance | "search frigo, filter price" works on mobile + desktop, state survives reload | ☑ 2026-12-12 |
| T3 | Autocomplete: ARIA combobox, ≥ 2 chars, debounce, products + categories + recent searches, `/api/search/suggest` | keyboard-only and touch usable || ☑ 2026-12-12 |
| T4 | Compare: 2–4 items, tray, `/compare` aligned specs + differences, mixed-category message | "compare two items" works, persists | ☑ 2026-12-12 |
| T5 | QR + store mode: codes, `/q/[code]` (anonymous session, SCAN event, 307), fallback, store-mode UI + switch, camera scanner with manual fallback, real 404 via proxy | correct product in store mode, slug change safe, cart kept on switch | ☑ 2026-12-12 |
| T6 | Admin: server sessions (scrypt), product edit with `updateTag`, QR admin (generate, remap, deactivate, PNG/SVG, labels) | unauthorised writes rejected; one edit shows in both modes | ☑ 2026-12-12 |
| T7 | Demo checkout: pickup/delivery form, transactional order with stock check, `/order/[id]` | happy path, invalid form, stock change, tampering | ☑ 2026-12-12 |
| T8 | Events + `/admin/analytics`: real counts, events vs sessions, dedupe | actions increment counts, no PII | ☑ 2026-12-12 |
| T9 | Assistant: deterministic tools, rule-based "Mode démo", then Gemini adapter (needs `GEMINI_API_KEY`) | brief §10 M4 cases, zero invented items | ☑ T9a demo mode 2026-12-12 · T9b Gemini 2026-12-13 |
| T10 | Photos + compliance: Unsplash retry, download-endpoint tracking, copy review, mobile hero | credits complete, tracking logged | ☑ 2026-12-13 |
| T11a | Performance pass, iOS input zoom, 404 decision, README, presentation script | measured vitals, docs match the app | ☑ 2026-12-13 |
| T11b | Brief gaps found in the T11a audit: "request a salesperson" (demo-only queue with explicit confirmation), FR/AR dictionary + RTL layout preparation | brief §7 and §1 | ☑ 2026-12-13 (salesperson request, Arabic dictionary and RTL layout) |
| T11c | Vercel + Neon deploy, printed QR on a real phone (needs the owner's accounts) | brief definition of done on the HTTPS preview | ☑ 2026-12-14 (see "Final production validation") |

**User actions:** T6 demo admin password in `.env` · T9 Gemini key · T11 Vercel + Neon accounts and the phone scan.

---

## Evidence log
_Commands actually run, results and known failures are appended here at the end of each milestone._

### 2026-12-12 · Phase 1
| Check | Command | Result |
|---|---|---|
| Lint | `npm run lint` | 0 problems |
| Types | `npm run typecheck` | pass |
| Unit | `npm test` | 19/19 pass (money, attributes, normalisation, synonyms, image loader) |
| E2E | `npx playwright test` | 23 pass, 1 skipped by design (crawl runs on desktop only): cart journey, server-side cart validation, favorites + pruning, 5 brief searches, empty search, scanner lookup, crawl (links, images, console) |
| Code review | `/code-review medium` | 7 findings, all fixed: favorites limit mismatch (shared `src/lib/limits.ts`), ghost favorites pruned, discount shown only against the base price, protocol-relative image URLs rejected, stale cart quote, product without variants, collection counts limited to active products |
| Build | `npm run build` | pass; 161 pages, product/category/collection pages prerendered |
| Screenshots | `scripts/shot.ts` on the production build, 360/390/768/1440 | home, category, product, search, cart, store reviewed |
| Overflow | `scripts/overflow.ts` | 0 px at 360 and 390 after fixing the sticky table column (scroll container now `relative`) |
| Nav fit | `scripts/measure-nav.ts` | fits at 1024/1280/1440/1600 (shorter labels, editorial links from `xl`) |

**Known limitations**
- Unknown product/category/collection slugs render the 404 page with HTTP 200 + `noindex`: with Cache Components the
  response is streamed before `notFound()` runs. A true 404 needs a slug check in `proxy.ts` (planned with Phase 3's `/q/[code]`).
- Search is the Phase 1 version (prefix match + small synonym list); typos, budgets and filters arrive in Phase 2.
- 11 products have no photo yet; Unsplash download-endpoint tracking is not wired yet.

### 2026-12-12 · T0 Foundation fixes and test harness
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 32/32 (new: thousands format, demo IDs, rate limiter incl. spoofing + memory bound, request error messages) |
| E2E | `npx playwright test` (run twice in a row) | 61 pass, 4 skipped by design (desktop-only or mobile-only checks). New: axe on 13 pages × 2 viewports, sort, variant price/stock, photo credit, mobile category sheet, editorial links at 1024–1440, 429 + Retry-After, busy-cart retry, scanner inline error keeps input, cart undo |
| Accessibility | `@axe-core/playwright` (WCAG 2.1 A/AA) | 0 violations above "minor" (fixed: utility strip landmark, list heading order) |
| Stable IDs | two consecutive `npm run db:seed`, md5 of all product/variant/category/collection IDs | identical |
| Build | `npm run build` | pass, 164 pages; category HTML contains H1 + products (audit item 5 is dev-only) |
| Screenshots | `scripts/shot.ts` on `next start`, 360/390/768/1440: home, product, category, cart, scanner | no console/network errors; 0 px overflow 360–768 |
| Skill reviews | web-design-guidelines, react-best-practices | fixed: touch-action + tap highlight + color-scheme, dialog overscroll-contain, spellCheck off on code field, Unsplash preconnect (sent as early `Link` header), `translate="no"` on wordmark, undo for cart removal, tablet product layout (2 columns from md), smaller nav payload to the client |
| Code review | `/code-review medium` | 4 findings: spoofable `x-forwarded-for` key (now `x-real-ip` / last hop + 10k key cap), limits too low for shared store Wi-Fi (now 600/min, 429 explained with retry), scanner input cleared on error (now controlled); demo-ID switch drops pre-existing local favorites/carts once — accepted, no real users yet |

**Known / deferred:** `npm audit` reports 3 high findings in the Prisma CLI's `effect` dependency (dev-only; the suggested fix downgrades Prisma).
Rug spec labels "Largeur/Hauteur" should read as width × length (content fix in T10). In-memory rate limiting is per instance.

### 2026-12-12 · T1 Search engine core
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 65/65. Search matrix (`tests/unit/search/`) runs on the seed data itself: every brief §6 example, Darija/Arabic (thlaja, ثلاجة, mraya, مراية, machina), typos (refrigirateur, mirroir, jacuzi), budgets (moins de, max, entre X et Y, 5 000, 2k, أقل من … درهم), capacities (kg, L incl. 8,5 L, couverts, places, cm incl. variant sizes), SKU incl. variant SKU, "pas cher" ordering, negatives (xyz, voiture, iphone, climatiseur → nothing; perceuse ≠ ponceuse; drill ≠ grill), approximate-match rule |
| E2E | `npx playwright test` (3 consecutive green runs on a fresh dev server) | 78 pass, 4 skipped by design. New `search.spec.ts`: typo, Arabic, SKU, budget chip, capacity chip, too-tight budget → "Voir les 4 produits"; axe on the empty-within-budget page |
| Performance | engine p95 (unit, 180 queries) < 30 ms; `next start` full `/search` page, 60 requests over 6 queries | p50 18 ms, p95 32 ms (target 300 ms); first cold request 307 ms |
| Screenshots | Playwright MCP 390 + 1440 | criteria chip, "Rechercher sans ces critères", empty-within-budget panel; no console errors |
| Code review | `/code-review medium` | 6 findings, all fixed with regression tests: unit ranges read as prices ("de 7 à 9 kg"), attached units/currency ("5000dh", "300l"), prices with centimes, filter-only empty state suggesting the whole catalog, result count capped at 60, index rebuilt on every request (now memoised on a version fixed with the cache entry; verified 1 build for 5 requests on `next start`) |

**Design:** in-process engine (`src/lib/search/`: `parse` → `dictionary` expansion → per-word matching exact/plural, prefix, typo → filters → ranking by field weight, category boost, stock).
Typos are only tolerated for words unknown to the catalog and dictionary, so real words never drift onto neighbours.
Household size ("pour 5 personnes") is shown as understood but not used as a filter (no invented capacity-per-person rule).
`basic.ts` and `synonyms.ts` were replaced. Search documents come from `getSearchDocuments()` (cached, tag `catalog`).
Test infrastructure note: a dev server left running for hours (2.4 GB RSS) made e2e requests take 10–13 s and failed unrelated tests; after a restart every run was green. If e2e fails broadly, restart `npm run dev` before debugging.

### 2026-12-12 · T2 Filters on search and category pages
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 78/78 (new `facets.test.ts`: every filterable attribute has a unique French URL parameter, URL sanitising, facets offered only when they can narrow the list, disjunctive counts, combined filters, no unknown values offered, chip labels, remove-one / clear-all links keep `q` and `tri`) |
| E2E | `npm run test:e2e:prod` (twice) | 89 pass, 5 skipped by design. New `filters.spec.ts` on desktop + mobile: tick capacities → URL → reload keeps state → remove a chip → clear all; price validation + apply; search + availability + sort; empty-with-filters → clear; quick successive ticks keep every choice. axe on a filtered category page |
| Stress | `E2E_PROD=1 npx playwright test filters --repeat-each=4` (and `=3` after review fixes) | 36/36, 27/27 |
| Code review | `/code-review medium` | 6 findings, all fixed: cross-listed products of another kind hid a category's filters (now the dominant kind ≥ 75 % decides), Rayon ignored secondary categories (now every listed category; options are subcategories), quick ticks could still drop a choice when an intermediate navigation landed, colliding checkbox ids, feature filters accepted any value (now only `1`), drawer left the page inert when rotating past `lg` (only the trigger is hidden now) |
| Screenshots | `scripts/shot.ts` on `next start` 360/390/768/1440 + Playwright MCP (drawer at 390) | sidebar on desktop, drawer below lg, filter + sort on one row at 360, chips wrap; overflow 0 |

**Design:** facets are pure functions (`src/lib/catalog/facets.ts`) over the search documents, shared by category pages and search.
Attribute filters appear only when the products are one kind (one attribute set); search adds a "Rayon" filter. Yes/no features are grouped under "Caractéristiques".
Checkboxes tick immediately (`useOptimistic`); the URL is the state (back/forward, sharing). Options with no remaining match stay visible but disabled with their 0 count.
Collections, Nouveautés and Promotions keep the plain listing (no facets) for now.

**Test infrastructure:** a dev server under 6 parallel workers compiles on demand and grows past 2 GB; some filter tests timed out there while passing serially and in production.
Added `npm run test:e2e:prod` (build + `next start` on :3100) as the reference run for milestones.

**Known:** the sort select uses 14 px text on phones (15 px before), and iOS Safari zooms into form fields under 16 px. To review in the T11 polish pass.

### 2026-12-12 · T3 Autocomplete
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 83/83 (new `suggest.test.ts`: 2-character minimum, partial words, Darija/Arabic/typos identical to the results page, capped lists with display-only fields, no guesses) |
| E2E | `npm run test:e2e:prod` (twice) | 109 pass, 5 skipped by design. New `autocomplete.spec.ts` on desktop + mobile: rayons + products + "Voir les N résultats", arrows / Enter / Escape with `aria-activedescendant`, Enter without selection searches and is remembered, recent searches + "Effacer l'historique", click a product, "Aucune suggestion", endpoint validation (400 / Arabic), form still works without JavaScript, axe on the open list |
| Stress | `E2E_PROD=1 npx playwright test autocomplete --repeat-each=3` | 60/60 |
| Code review | `/code-review medium` | 4 findings, all fixed with tests: in-page cache kept prices for the whole session (now expires after 60 s like the API), list collapsed after an earlier failed request, Enter during Arabic/accent composition picked a suggestion (test fails without the guard: verified), "Effacer l'historique" unreachable by keyboard (list now closes only when focus leaves the whole search) |
| Screenshots | Playwright MCP 390 + 1440 | list under the field, thumbnails, prices, two-line names; typo "jacuzi" suggests spas |

**Design:** `GET /api/search/suggest` (Zod, rate-limited, `private, max-age=60`) runs the same engine as `/search`, so suggestions never contradict the results page; approximate matches are not suggested.
The field is an ARIA 1.2 combobox but still a GET form (works before hydration and without JavaScript). 150 ms debounce, aborted stale requests, a small in-page cache.
Suggestions are fetched only while the list is open (a prefilled field on `/search` does not fetch on load). Recent searches (6) stay in this browser's localStorage.

### 2026-12-12 · T4 Compare
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 91/91 (new `compare.test.ts`: aligned spec rows and differences, gaps in centimes, ties all "le moins cher", no gap for different kinds or version-dependent prices, rows nobody communicates dropped, cheaper / next-up alternatives) |
| E2E | `npm run test:e2e:prod` (twice) | 129 pass, 5 skipped by design. New `compare.spec.ts` on desktop + mobile: 2 fridges from the listing → tray → `/compare`, differences flagged, gap "+2 500 DH", persists after reload; "only differences"; add an alternative / remove a column; 5th product refused with a message that clears once there is room; mixed kinds explained; empty and vanished-product states; a shared link does not replace the visitor's list. `/compare` pages added to the axe list |
| Stress | `E2E_PROD=1 npx playwright test compare --repeat-each=3` | 48/48 |
| Code review | `/code-review medium` | 5 findings, all fixed with tests: endless "Chargement" with an invalid or vanished saved id (mutation-checked), refusal message stayed after the list changed, only one of tied cheapest products tagged, exact gaps stated for version-dependent prices, a shared link silently replaced the visitor's own list (now an explicit "Remplacer ma comparaison") |
| Screenshots | MCP 390 + 1440, `scripts/shot.ts` 360 + 768, `scripts/overflow.ts` 360/768 | values aligned under each product on phones (label row above), 3–4 products scroll sideways inside the table, no page overflow |

**Design:** `/compare?ids=` is server-rendered from validated ids, so a comparison can be shared. The device list (localStorage, max 4) follows the page only when it was empty or was this page's list.
Rows come from the attribute set (`specRows`), so labels and units match the product page. Gaps are computed in centimes and shown only between products of the same kind with fixed prices.
Different kinds get price and availability side by side, plus "Garder seulement : …" for any kind with 2+ products. Alternatives: closest cheaper and next more expensive in stock, same kind and rayon.
**Known issue:** the 4-column phone view scrolls sideways; spec labels scroll with the values, so after scrolling right a label can be out of view. To revisit in T11 (sticky label) if it bothers testers.

### 2026-12-12 · T5 QR codes and store mode
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 98/98 (new `qr.test.ts`: typed-code normalisation incl. O/I/L look-alikes, label URL from any host vs unrelated QR codes, demo codes stable and unique, return path sanitiser blocks open redirects) |
| E2E | `npm run test:e2e:prod` (twice) | 155 pass, 5 skipped by design. New `store-mode.spec.ts` on desktop + mobile: scan → product in store mode with canonical link unchanged; 307 + `no-store` + httpOnly 2-hour cookies; scan event read from the database (anonymous session id, no other column); mode persists while browsing; "Passer en ligne" keeps cart and favorites; `?mode=store` alone stays online; unknown / retired / malformed codes → fallback with search; renamed product keeps its label; withdrawn product → "plus active"; typed code = scan recorded `via: saisie`; camera: opens only this site's `/q/CODE`, refused permission, unrelated QR, stop during start, unsupported browser. Scanner fallback and store page added to the axe list |
| Stress | `E2E_PROD=1 npx playwright test store-mode --repeat-each=3` | 66/66 |
| Code review | `/code-review medium` | 2 findings, fixed with tests: camera came back on when stopped during start (mutation-checked: test fails without the guard), label of a withdrawn product said "code inconnu" |
| Screenshots | MCP 390 / 768 / 1440, overflow measured at 360 / 768 / 1440 | banner one row on phones, store block under price and buttons, fallback alert, 0 overflow |

**Design:** codes are 6 Crockford base32 characters (demo codes derived from the SKU so reseeds keep printed labels; admin codes will be random), mapped to the product id, resolved at scan time.
`/q/CODE` returns a relative 307 (`no-store`), sets `bc_store` (store slug) and `bc_sid` (random UUID) for 2 hours, and records `QR_SCAN` with no IP, user agent or fingerprint.
Store mode is read from the cookie in `<Suspense>` holes (banner, store block), so pages keep their static shell; `?mode=store` in a URL never enables it. It changes emphasis only: indicative zone marked "démo, non vérifié", one-tap comparisons with close in-stock models.
The in-page camera uses `BarcodeDetector` when available (starts only on tap), otherwise explains the phone camera and typed-code alternatives.
**Not done here:** real-phone test of a printed label (T11, needs HTTPS deploy); the "Demander un vendeur" demo queue (brief: optional) and the assistant action (T9). Real HTTP 404 for unknown product slugs (still 200 + noindex) moved to T11: it needs a cached slug list in `proxy.ts` and is unrelated to labels.


### 2026-12-12 · T6 Admin
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 106/106 (new `admin-auth.test.ts`: scrypt hash/verify and salting, signed session tokens (expiry, tampering, other secret, bound to the password hash), typed amounts → centimes incl. fr-MA "8.990", return path after login) |
| E2E | `ADMIN_PASSWORD=… npm run test:e2e:prod` (twice) | 164 pass, 8 skipped by design, 0 server errors. New `admin.spec.ts`: every admin URL and the QR image 307 to login without a session (forged cookie too), login returns to the page asked for, logout; wrong password = one generic message, 11th try refused; price edit visible at once online and in store mode, then restored; crossed-out price ≤ price refused with typed values kept; write after the session ended → "session expirée", nothing written; labels: create (unknown SKU refused), scan, deactivate → fallback, reactivate, remap → scan opens the new product, SVG/PNG downloads, print sheet. Writes run on desktop only, in order. `/admin/login` added to the axe list |
| Stress | `E2E_PROD=1 npx playwright test admin --repeat-each=3 --workers=1` | 21/21 (one worker: copies of the serial group would edit the same product) |
| Code review | `/code-review medium` | 7 findings, all fixed: "8.990" read as 8,99 DH, expired session silently dropped a save (proxy now lets actions answer), no admin error page, remap/toggle of a vanished label crashed, stock shown as a total but saved to one store, crossed-out price not checked against variant prices, remap to a product not on sale reported as success |
| Screenshots | scripted login, 1440 + 390, print media | list, edit form, labels, printable sheet (3 per row, QR + code + short URL + demo price); 0 overflow |

**Design:** the storefront moved into the `(shop)` route group so the admin has its own frame. Sessions: signed httpOnly cookie on `/admin`
(8 h, SameSite strict), bound to the password hash; `src/proxy.ts` gives a real 307 before rendering; pages and actions re-check against the
database. Product writes run in one transaction and call `updateTag(CATALOG_TAG)`. Labels keep their printed code when remapped or
deactivated; new codes are random. The demo admin comes from `ADMIN_EMAIL` / `ADMIN_PASSWORD` at seed time (no default password).
**Known limits:** sessions are stateless (logout ends the session on that device only); admin lists filter in memory (fine for the demo
catalogue, to move to the database with an accent-insensitive index for a real one); product creation and photo upload are not in scope (status
"Archivé" withdraws a product).

### 2026-12-12 · T7 Demo checkout and orders
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 114/114 (new `checkout.test.ts`: Moroccan phone numbers in local and +212 forms, every field error reported at once incl. delivery fields, order lines limited to ids and quantities) |
| E2E | `npm run test:e2e:prod` (twice) | 174 pass, 12 skipped by design, 0 server errors. New `checkout.spec.ts`: cart → checkout → invalid form (errors next to fields, values kept, no order) → pickup (desktop) or delivery (mobile) → confirmation with reference; order snapshot, stock decremented, cart emptied; confirmation hidden from another browser; axe on the filled form and the confirmation; stock taken meanwhile → refused with the summary updated; price changed after display → refused, never charged silently; two customers on the last unit → exactly one order; tampered fields (quantity over stock, lowered total, unknown item, broken JSON) → refused, nothing written; empty cart. `/checkout` added to the axe list |
| Stress | `E2E_PROD=1 npx playwright test journeys checkout --repeat-each=3 --workers=1` (twice) | 90/90 |
| Code review | `/code-review medium` | 3 findings, all fixed: stock quoted over all stores but taken from one (now the same rows, locked with `FOR UPDATE`); after a "price changed" refusal the old total could be resent before the new quote arrived (quote now stale until the re-quote answers); delivery fields could stay hidden when the browser restored the radio |
| Screenshots | scripted, 360/390/768/1440 + confirmation 1440/390 | form with errors, summary, confirmation; 0 overflow |

**Design:** the client sends variant ids, quantities and the total it displayed; the server re-reads prices and stock in one transaction,
refuses if the total differs (no silent repricing), locks the inventory rows and decrements them, then snapshots title, reference, unit
price and quantity per line. Reference `DEMO-XXXXXX` (Crockford). The confirmation shows contact details, so it opens only in the browser that
placed the order (httpOnly cookie listing its order ids). No payment, notification or fulfilment; delivery fees are shown as "à confirmer"
(no policy invented) and the total covers items only. A `CHECKOUT_DEMO` event is recorded (anonymous session id, no contact data).
**Known limits:** no order list in the admin yet (T8 counts checkouts); stock is not given back when a demo order is deleted.

### 2026-12-12 · T8 Events and analytics
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 118/118 (new `analytics.test.ts`: periods, events kept apart from sessions, sessions never added across modes, empty state, product ranking) |
| E2E | `npm run test:e2e:prod` (twice) | 186 pass, 12 skipped by design, 0 server errors. New `analytics.spec.ts`: product view counted once per session and 30 min (reload not recounted), add to cart, comparison of 2 products, anonymous httpOnly session cookie, no identifying column in `Event`; scanned visit counted in store mode with the scan's session; stray store cookie stays online; `/api/events` refuses scans, bad ids, plain-text and cross-site posts, ignores unknown products; dashboard (period switch, tiles, top products, axe) and its 307 without a session; reset needs the confirmation box |
| Stress | `E2E_PROD=1 npx playwright test analytics --repeat-each=3 --workers=2` | 36/36 |
| Manual | scripted reset on the dev database | "250 événements supprimés", empty state shown, 0 rows left |
| Code review | `/code-review medium` | 3 findings, all fixed: typed label codes kept a 2 h session (now 30 min like scans), other sites could inflate counts with plain-text posts (JSON + same-origin required), any `bc_store` cookie counted as in store (now only the real store, also for checkouts) |
| Screenshots | scripted, 1440/768/390/360 + empty state | tiles, tables (scroll inside a focusable region on phones), reset; 0 overflow |

**Rules (shown on the dashboard):** a session is a random id in an httpOnly cookie, ended by 30 minutes without activity; it is a
device, not a person. Views, comparisons (products shown in a comparison of 2+) and add-to-cart count once per session, product and
30 minutes; every scan and every demo checkout counts. No IP, user agent, fingerprint or contact data is stored; no sale is attributed
to a scan. Counts are real rows only (tests and the team's own trials included), with a confirmed "reset counters" before a presentation.
**Known limits:** dedupe is best effort (two beacons in the same instant may both count); a visitor blocking cookies gets a new session
per event; bots that run JavaScript are counted.

### 2026-12-12 · T9a Assistant: catalogue tools and "Mode démo"
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 127/127 (new `assistant-understand.test.ts`: the 4 brief prompts, Darija and Arabic intents, household size in digits / French / Darija / Arabic words incl. "2 enfants, on est 4", energy vs water consumption, sizing ranges shared with the home guide, boundaries) |
| E2E | `npm run test:e2e:prod` (twice) | 208 pass, 12 skipped by design, 0 server errors. New `assistant.spec.ts`: quick prompts on a product page (family of 5, cheaper model with price gap and spec differences computed in code, No Frost, accessories) labelled "Mode démo"; missing spec, sold-out product (alternatives in stock), no accessories → said plainly; French / Darija / Arabic; search-page family and cheapest questions; kind named in the question wins over the page search; filters disclosed; ordinary words do not trigger unrelated specs; every product in answers exists and is on sale; prompt injection returns no secret; input limits, cross-site and plain-text posts refused; `ASSISTANT_QUESTION` event without the question text; API failure → error with a catalogue search link; store mode links to the assistant; axe on the panel |
| Stress | `E2E_PROD=1 npx playwright test assistant --repeat-each=3` | 66/66 |
| Code review | `/code-review medium` | 7 findings, all fixed: search-page follow-ups looped, "moins cher" limited to 50 hits and blind to filters (now all hits, filters disclosed), fridge sizing contradicted the home guide (one shared table), first-word spec matching ("passe" → lave-vaisselle), discount shown when compare-at ≤ price, "consommation" always read as energy class, first number taken as household size |
| Screenshots | scripted, 360/390/768/1440 | panel with two answers and a product card; 0 overflow |

**Design:** `/api/assistant` (Zod, same-origin JSON only, 120/min per address) loads on-sale catalogue data through the cached queries
and answers with rules (`src/lib/assistant/understand.ts`, pure) and catalogue tools (`demo.ts`: product specs, curated accessories,
same-kind cheaper alternative, stock and indicative zone, search). Answers are structured (paragraphs, real product cards, follow-ups,
search fallback) and rendered as text. Household sizing is an indicative rule of thumb shared with the home page guide and labelled as
such. The panel says "Mode démo … sans intelligence artificielle"; the conversation is kept in the page only, questions are not stored.
**Known limits:** answers are in French (Arabic questions get a note); questions outside the recognised intents fall back to a catalogue
search. Next: T9b, a Gemini adapter using the same tools, with this mode as fallback.

### 2026-12-13 · T9b Assistant: Gemini adapter (ADR-004)
| Check | Command | Result |
|---|---|---|
| Lint / types | `npm run lint`, `npm run typecheck` | 0 problems / pass |
| Unit | `npm test` | 138/138 (new `assistant-gemini.test.ts` with a scripted fake Gemini: tool loop, thought signatures sent back unchanged, cards only from tool results, invented / planted / spec-derived amounts refused, amounts in DH, Dhs, MAD before the number, Arabic-Indic digits and درهم, budget only when stated in words, 503 retried once and 429 not, every parallel call answered, endless loops stopped with the last request limited to `reply`, tool input validation) |
| E2E | `npm run test:e2e:prod` (twice) | 208 pass, 20 skipped by design (incl. the opt-in live Gemini spec), 0 server errors. Runs in demo mode (`ASSISTANT_MODE=demo` set by the Playwright web server). The demo specs skip with a message if a reused server answers with Gemini |
| Live Gemini | `ASSISTANT_MODE=ia E2E_PROD=1 npx playwright test assistant-ia --project=desktop` | 4/4: panel label and disclosure; family of 5, prompt injection and a budget search, each grounded (or a correct labelled fallback); every card is an active product |
| Manual live questions | dev server, spaced to respect the free quota | French, Darija and Arabic answered from the catalogue (prices, No Frost, colours and 38 dB checked against the database); warranty and delivery reported as "non renseignés"; "perceuse < 1000 dh" → none, nearest real model 1 090 DH. Observed: free-tier 429 / 503 → demo fallback with a note |
| Stress | `E2E_PROD=1 npx playwright test browse --repeat-each=5 --project=mobile` | 20/20 (a single earlier failure of the category sheet test did not reproduce) |
| Code review | `/code-review medium` | 5 findings, all fixed: mode label baked at build time (now read at request time under Suspense), the amount check could be beaten by numbers in the question or in specs (now price fields and stated budgets only), amounts in other spellings missed, no IA-specific rate limit (8/min per address, 30/min per server, then demo), extra parallel calls left without a response |
| Screenshots | scripted, 360/390/768/1440 (IA mode) | "Assistant IA" tag, Gemini disclosure, Darija answer with a real product card; 0 overflow |

**Findings during live tests:** `mode: "NONE"` (plain text without tools) made Gemini invent a market overview
naming real retailers, so it is never used: every turn is a tool call. Forcing `reply` while the model still wants to search
can produce an empty `MAX_TOKENS` answer, so it is applied only to the last allowed request, and the fallback covers it.

### 2026-12-13 · T10 Photos, compliance, mobile hero, copy
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 138/138 |
| E2E | `npm run test:e2e:prod` (twice) | 210 pass, 22 skipped by design, 0 server errors |
| Flaky test root cause | `E2E_PROD=1 npx playwright test browse --repeat-each=10 --project=mobile` (×3) | 180/180, previously about 1 failure in 10 |
| Code review | `/code-review medium` (twice) | 1 finding (hero focus order did not follow the new visual order), fixed by reordering the DOM; then 0 |
| Screenshots | scripted, 360/390/768/1440 | hero photo starts at 292 px on phones (was 627–653 px, below the first screen); desktop pixel-identical; 0 overflow |

**Photos.** Third Unsplash pass (`scripts/images/search.ts --retry`: 2 new queries × 11 products, contact sheets, full-size checks for logos):
1 accepted (generic flap shoe cabinet), 10 still on honest placeholders. Reasons are recorded in `scripts/images/selections.ts`:
- visible brands: Philips and Ninja air fryers, a Mirka sander, welders shown with brand names and a person in an advertising pose,
  water heaters;
- wrong product type: only mains floodlights for the solar light, only front-loaders for the top-load washer, only
  wooden hot tubs for the inflatable spa.

70/80 products now have photos, and `/credits` lists all 80 photos in use.

**Unsplash download tracking.** `scripts/images/track-downloads.ts` calls each used photo's `download_location` (API guideline). It can be resumed, never
prints the key, checks the host and stops before the hourly quota. Reported photos are logged with a timestamp in
`scripts/images/download-log.json` (committed). All 80 photos in use were reported by 2026-12-13 12:46, after three hourly runs (27, then 49, then 4).

**Mobile hero.** The DOM order is now headline → photo → text and actions, so the photo with its product markers is on the first screen
and the focus order matches (e2e test). Desktop uses a two-row grid and is unchanged.

**Bug fixed: the category sheet sometimes did not open on mobile.** The bottom bar's Suspense fallback contained its own `<dialog>`,
and React destroyed it when the bar re-rendered with the current URL: a tap before that did nothing, or the sheet opened and then vanished.
The sheet now renders once, outside the boundary, and opens with native Invoker Commands (`commandfor` / `command`), so it works
before hydration. The e2e test opens and closes it with JavaScript disabled.

**Copy.** No English or all-caps labels found. Non-breaking spaces were added before ":" in the assistant intros (a colon wrapped onto
its own line at 390 px). Known polish item: about 140 other French spaces before `: ? !` are still regular spaces. Changing them is
deferred because many are inside strings that tests compare exactly.

### 2026-12-13 · T11a Performance, phone fields, docs
**Web vitals** (`node scripts/perf/vitals.mjs http://localhost:3100 slow4g|4g` on the production build, Pixel 7 emulation,
Chrome performance APIs; no Lighthouse dependency added). The script also checks that the hero photo is never upscaled.

| Page | Slow 4G (1.6 Mbit/s, 150 ms, CPU ×4) LCP, before → after | Typical 4G (9 Mbit/s, 85 ms, CPU ×4) LCP / CLS |
|---|---|---|
| `/` | 5.85 s → 4.77 s | 0.93 s / 0.000 |
| `/categories/refrigerateurs` | 1.59 s → 1.54 s | 0.52 s / 0.000 |
| `/search?q=frigo moins de 6000 dh` | 1.15 s → 1.16 s | 0.43 s / 0.000 |
| `/products/refrigerateur-2-portes-450l-no-frost` | 2.35 s → 2.08 s | 0.56 s / 0.000 |

Causes found and fixed:
- `priority` is deprecated in Next 16 and no longer raised fetch priority, so `Frame` and the hero now use `preload` + `loading="eager"` + `fetchPriority="high"`.
- The hero's `sizes` now matches the real slot, and its weight is controlled by quality (q45): about 110 KB on phones instead of 218 KB, and sharp
  from 360 px at 2.6× to 1440 px at 2×. A first attempt that declared a 315 px slot (85 KB, LCP 4.27 s) left the photo upscaled between 480 and 639 px;
  the review caught it.
- The `latin-ext` font subset (52 KB) is dropped, because Google's `latin` subset covers French.

On slow 4G the home page is still limited by shared bandwidth: about 880 KB in the first seconds, mostly lazy photos within Chrome's
loading distance, scripts and the variable font. Blocking time stays below 65 ms, and CLS is at most 0.031.

**Phone fields.** A new e2e test measures every input, select and textarea on 7 pages at phone size: each must be at least 16 px, or iOS Safari zooms on focus.
It found the sort select (14 px), now fixed. Checkout fields were already 16 px.

**Unknown product URLs.** Next 16 documents that with Cache Components the prerendered shell sends a 200 first, and the
not-found UI streams with `noindex`. A true 404 would need a database lookup in `proxy.ts` on every product request, and the proxy
may run as a separate function. Decision: keep the documented behaviour (the URLs are never indexed). This is recorded in the README's known limits.

**Docs.**
- `README.md` was rewritten. It covers setup, demo access from `.env`, what the demo does, the honesty rules, known limits and the integration path.
  Every claim was checked against the code (routes, synonyms, facets, scan counts, store-mode switch).
- `docs/PRESENTATION.md` gives the 20-minute script in brief §11 order, the "why not plain QR labels" argument, the validations to ask for and a pilot proposal.

**Audit findings for T11b.** The brief's "request a salesperson" feature is missing from the app and from the earlier plan. RTL preparation needs
the physical left/right utility classes converted to logical ones. The first estimate of "about 890" was a search artefact; the real
count was 81 (see T11b part 2).

### 2026-12-13 · T11b (part 1) "Demander un vendeur" and the owner deployment guide
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 140/140 (new `qr-url.test.ts`: label address guard, incl. `[::1]` and `0.0.0.0`) |
| E2E | `npm run test:e2e:prod` (twice) | 216 pass, 24 skipped by design, 0 server errors |
| Stress | `E2E_PROD=1 npx playwright test store-mode admin -g "vendeur\|seller\|need a session" --repeat-each=3 --workers=1` | 21/21 |
| Concurrency | 5 simultaneous `requestAssistance` calls for one device and product (tsx script against the dev DB) | with the advisory lock: 1 row, 1 event (`created,already×4`); the same code without the lock: 5 rows, 5 events |
| Code review | `/code-review medium` | 4 findings, all fixed: duplicate rows under concurrent posts (fixed with a per device+product `pg_advisory_xact_lock`), rate limit too low for phones sharing the shop's Wi-Fi (10 → 60/min; duplicates are already refused per device), IPv6 loopback not caught by the label guard, admin nav overflowing by 81 px at 360 (now wraps; e2e checks 4 admin pages for sideways scroll on phones) |
| Screenshots | 360/390/768/1440 | confirmation dialog and result message; admin queue and nav; 0 overflow |

**Feature (brief §7: "Request salesperson: demo-only queue… with explicit confirmation, not a false notification").**
- **Where:** only in store mode, in the store panel of a product page.
- **Confirmation:** a native `<dialog>` that opens before hydration states that the request joins a demo queue shown in the admin, that no salesperson is notified, and that in the shop one should ask at the front desk. No personal data is asked for or stored.
- **Server action:** Zod and a rate limit; refused outside real store mode. It inserts one `AssistanceRequest` and the `ASSISTANCE_REQUEST` event in a single transaction, and only once per device and product every 10 minutes ("déjà dans la file").
- **Admin:** `/admin/demandes` lists the queue (open requests oldest first, with the product's zone in that store), with "Marquer comme traitée". The statistics page gains a "Demandes de vendeur" tile (a brief §11 pilot metric).

**Label address guard.** In a production build, `/admin/qr` and the print sheet show "N'imprimez pas encore" when
`NEXT_PUBLIC_SITE_URL` is missing, invalid or local, so nobody prints labels a phone cannot open.

**Owner guide.** `docs/GUIDE_DEPLOYMENT.md` gives the step-by-step deployment (Neon, then Vercel, then the public address), the
smoke checks, and the real-phone QR checklist (brief Milestone 3). It is written to be followed alone or with an AI. It
never asks for a secret in a chat, and it keeps the admin password out of Vercel (only its hash is in the database).

### 2026-12-13 · T11b (part 2) Arabic preparation: dictionary and right-to-left layout
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 143/143 (new `i18n.test.ts`: same keys in French and Arabic, none empty, Arabic strings in Arabic script, French default LTR, Arabic RTL) |
| E2E | `npm run test:e2e:prod` (twice) | 220 pass, 24 skipped by design, 0 server errors. French wording is unchanged (all existing text assertions still pass) |
| RTL | new `tests/e2e/rtl.spec.ts` (desktop + mobile) | French pages declare `dir="ltr"`. Switched to `dir="rtl"`, 6 pages (home, category, search, product, compare, checkout) have no sideways scrolling, the logo and the first bottom-bar item move to the right, "8 990 DH" keeps its order, and the breadcrumb chevrons flip |
| Code review | `/code-review medium` | 0 findings |
| Screenshots | RTL at 390 and 1440 | home, category, search, product, compare and checkout mirror cleanly; the hero's photo markers stay on their spots (intended) |

**Layout.**
- 73 physical utilities became logical (`ms/me/ps/pe`, `start/end`, `text-start/end`, `border-s`), with variants and negative values kept.
  An inventory script found 81 physical classes in total. The rest are deliberate: `inset-x` is symmetric, and the hero's photo markers
  and their bubbles keep physical positions because the photo is not mirrored. The bubbles' text alignment does follow the reading direction.
- Amounts are isolated (`dir="ltr"` in `Price`), characteristic values use `<bdi>` (each value takes its own direction), and the
  directional icons (breadcrumb chevron, admin back arrows) get `rtl:-scale-x-100`.

**Dictionary.** `src/lib/i18n/` holds `fr.ts` (the source of truth for the key shape), `ar.ts` (typed against it; Modern Standard
Arabic, to be reviewed by a native speaker from the shop) and the locale config (`DEFAULT_LOCALE = "fr"`; direction per locale,
used for `<html dir>`). The site frame reads it: skip link, demo strip, editorial links, category nav label, header actions, bottom
bar and store banner. Pages and product data stay in French: the brief does not require full translation.

**Still to do to switch Arabic on** (after demo validation): choose the locale per URL (`/ar/…`) or per setting, translate the pages and
the catalogue, and pass `lang`/`dir` from the chosen locale.

### 2026-12-13 · Polish: French typography and home page speed
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 144/144 (new `french-typography.test.ts`, proved to fail on a regular space before ":") |
| E2E | `npm run test:e2e:prod` (twice) | 220 pass, 24 skipped by design, 0 server errors |
| Vitals | `node scripts/perf/vitals.mjs http://localhost:3100 slow4g\|4g` | home LCP on slow 4G 4.77 s → 3.96 s, on 4G 0.87 s; other pages unchanged; hero sharp at every tested width and density |
| Code review | `/code-review medium` | 0 findings |

**Typography.**
- 90 user-facing strings in 41 files now use a no-break space (U+00A0) before ":" and inside « », and a narrow no-break space (U+202F) before ; ! ?.
- The change was made by a script limited to string literals and JSX text, and every candidate was reviewed by hand. Four code look-alikes were rejected: a ternary
  caught between `<` and `>` and three nested template ternaries. Search regexes, the assistant's intent parser and the model-facing Gemini files are excluded.
- A unit test scans `src` so a regular space cannot come back.

**Home speed.**
- Phone `sizes` values now follow the real slot widths (a share of the scroller's content box at each breakpoint).
- `imageSizes` gains a 480 step, so category tiles fetch 384 px files instead of 640 (the 8 tiles drop from 291 KB to 154 KB) and product rails fetch 480 px files.
- What remains on slow 4G is the hero (109 KB) and the variable font (128 KB) sharing bandwidth. Dropping the font's width axis would change the
  design, so it was not done.

### 2026-12-13 · Production fixes: Gemini in demo mode, PostgreSQL SSL warning, session race
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 150/150 (new `diagnostic.test.ts`: `assistantStatus`, `sslModeOf`, `pingGemini` with 200/400/404/429/network errors, key redaction) |
| E2E | `npm run test:e2e:prod` (twice) | 224 pass, 24 skipped by design, 0 server errors |
| Stress | `E2E_PROD=1 npx playwright test assistant autocomplete --repeat-each=5` | 220/220 |
| Live Gemini | `ASSISTANT_MODE=ia E2E_PROD=1 npx playwright test assistant-ia --project=desktop` | 4/4 |
| Manual | dev server with the local key | "Tester Gemini" gives HTTP 200 in 841 ms; a question is answered with `mode: "ia"`; log line `[assistant] mode=ia key=present forced=absent gemini=called answeredBy=ia ms=2465` |
| Code review | `/code-review medium` | 2 findings, fixed: the Gemini test used the generic admin limit (now 5/min plus the assistant's server-wide budget), and Google's error detail was logged unredacted (now `redactKey`) |

**Root causes.**
1. **Demo mode in production.** It can only come from `assistantMode()` returning "demo" at runtime: the deployment read no `GEMINI_API_KEY` (or `ASSISTANT_MODE=demo`).
   - **Confirmed:** the compiled code reads the variable at runtime, and nothing in the repo forces demo mode.
   - **Still a hypothesis until the owner checks `/admin/diagnostic`:** the exact Vercel-side cause (variable scope, added after the deployment was built, or name).
   - The route used to log nothing when the key was missing. It now logs one line per question (mode, key present yes/no, Gemini called, outcome), without the question or the key.
2. **SSL warning.** pg 8 treats `sslmode=require` as `verify-full` and warns that pg 9 will not. `sslmode=verify-full`, written explicitly, keeps exactly
   today's checks (certificate and host name) and removes the ambiguity. This is a configuration change only, documented in the guide.
   `uselibpqcompat=true` was rejected because it turns verification off.
3. **Session race (existing bug, made a test flaky).** A question sent while the first page-view beacon was in flight created its own anonymous id,
   so one visit counted as two sessions. Reproduced deterministically by holding the beacon's response. Fixed in `track.ts`: `tracksSettled()`,
   which the assistant awaits for at most 1.5 s. Verified on a production build: 3 visits out of 3 had a single session. A new e2e test covers it.

**Added:** `/admin/diagnostic`, which shows the assistant's mode, whether the key is present, `ASSISTANT_MODE`, the model, a "Tester Gemini" button, the Vercel environment, commit and region, the database
`sslmode` and the label address. No secret is displayed; the page's HTML is checked for that in e2e.

**Production verification (2026-12-13, owner, via `/admin/diagnostic` on commit `ac7b3ee`, `production`, region `fra1`):**
- **Assistant:** after a Redeploy, the key is read. Mode "Assistant IA (Gemini)", model `gemini-3.5-flash-lite`, and "Tester Gemini" gives HTTP 200 (437 ms,
  then 3298 ms: Google's latency varies). This confirms the diagnosis: the earlier deployment did not have the key at runtime.
- **Database:** `DATABASE_URL` was changed to `sslmode=verify-full` and redeployed. The diagnostic now shows "verify-full : Certificat et nom du serveur vérifiés".
- **Labels:** the public address is correct. Owner tests earlier: a QR label scanned on a real phone opens the right product in store mode.
- **SSL warning gone:** with the Vercel logs filtered on the latest deployment, there is no "SECURITY WARNING" after browsing several pages. The lines seen
  earlier (20:09 to 20:17) came from the deployment before the Redeploy: Vercel's log view mixes deployments by default.
- **Still to report (guide part F):** the remaining real-phone checks.

### 2026-12-13 · In-page QR scanner on iPhone Safari
| Check | Command | Result |
|---|---|---|
| Lint / types / unit | `npm run lint`, `npm run typecheck`, `npm test` | 0 problems / pass / 150/150 |
| E2E | `npm run test:e2e:prod` (twice) | 230 pass, 24 skipped by design, 0 server errors |
| Scanner stress | `E2E_PROD=1 npx playwright test store-mode -g "camera scanner" --repeat-each=5` | 70/70 (×3 runs). One earlier run had 2 timeouts while the machine was saturated (page setup itself timed out). They did not recur. |
| Lazy loading | production build, network log | jsQR (126 KB, 45 KB gzip) downloads only after "Scanner avec la caméra"; the scanner page loads a 3 KB module; the home page loads neither |
| Code review | `/code-review medium` | 1 finding, fixed: hiding the page while the camera was starting cancelled the start silently. Now only a running camera is released, with a message (e2e test added) |

**Root cause.** `qr-scanner.tsx` relied only on `BarcodeDetector`, which Safari does not implement. Without it, the page showed "Ce navigateur ne lit pas les QR codes
dans la page" without ever opening the camera, so the owner's camera permission made no difference.

**Fix.**
- `qr-decoder.ts` uses native detection when the browser reads `qr_code`, and otherwise jsQR (`jsqr@1.4.0`: Apache-2.0, no dependencies, no install scripts,
  checked before installing). jsQR is loaded on demand while the camera permission is asked.
- Frames are downscaled to at most 640 px. The rear camera is requested as `ideal`.
- The stream is always closed if decoding cannot start, and a running camera is released when the tab is hidden or the page is left.
- Unchanged: `codeFromScan` validation, `/q/CODE` (scan statistics and store mode), the messages, the design and the manual reference field.

**E2E.** In a browser without `BarcodeDetector`, a "camera" filming a real QR code (generated with `qrcode`) opens the right product in store mode, and an unrelated QR code is
explained. A browser without any camera API gets the alternatives. The old test that required the "cannot read" message was replaced.

**Not done.** WebKit engine run: the installed WebKit build (2388) does not match Playwright 1.66 (2405), and a download needs the owner's approval
(`npx playwright install webkit`). The real iPhone test is the deciding check.

**Also fixed (test only).** The analytics dashboard test assumed counts below 1000. It now accepts French grouping ("1 076").

**Noted, not changed.** `npm audit` reports 3 high-severity findings in Prisma's CLI (`prisma` → `@prisma/config` → `effect`, a ReDoS). They predate this change, and the fix is a breaking Prisma upgrade.

### 2026-12-14 · Scanner: camera preview centered on start
- Starting the camera scrolls the preview to the middle of the screen (`scrollIntoView({ block: "center" })`, smooth unless the
  shopper prefers reduced motion), already while the permission prompt is showing.
- **E2E (mobile):** the preview sits between the sticky header and the bottom bar. With `scrollIntoView` disabled, the same test fails, so it
  really checks the behaviour.
- **Results:** `npm run test:e2e:prod` (twice) 231 pass, 0 failed, 0 server errors; scanner specs `--repeat-each=5` 75/75. Commit `d22921e`.

### 2026-12-14 · Admin: demo orders list (`/admin/commandes`)
- **Page:** demo orders newest first, 20 per page, searchable by reference, customer name or phone (`06…` or `+212…`). Each order unfolds into its
  items (prices as ordered) and the contact details, which are shown only to a signed-in admin. On phones the items are a list rather than a table.
- **Links:** a "Commandes" nav item, and a link from the "Commandes de démonstration" tile in Statistiques.
- **Code review:** 2 findings, fixed and tested: a page number past the end now shows the last page, and an international prefix is read as the leading 0.
- **Results:**
  - lint 0, typecheck pass, unit 150/150;
  - `npm run test:e2e:prod` pass 2: 232 pass, 0 failed, 0 server errors;
  - pass 1: 230 pass and 2 timeouts while the home page waited for Unsplash photos (unrelated; the two specs then passed 85/85 with `--repeat-each=5`).
- **Commit:** `8c5346d`, pushed together with this documentation. It is **not yet validated in production by the owner**.

## Final production validation (2026-12-14)

**Site:** https://boncoin-theta.vercel.app (Vercel, functions in `fra1`; Neon PostgreSQL, Frankfurt).

**Deployed commit:** at the time of the owner's validation, the last pushed commit was `d22921e` (scanner fixes included). The owner checks the
running commit on `/admin/diagnostic`. The documentation commit and `8c5346d` (orders list) were pushed afterwards and deploy automatically.

**Owner checks** (`docs/GUIDE_DEPLOYMENT.md`, parts E and F, all ticked):

| Area | Result |
|---|---|
| Home page | demo banner and photos shown |
| Search | "refrigirateur" (misspelt) finds refrigerators |
| Product page and assistant | answered live by Gemini (AI mode) |
| Cart and demo checkout | pickup order placed, `DEMO-…` reference shown |
| Statistics | interactions recorded |
| Diagnostic page | works |
| Native phone camera | recognises the label; the QR codes use the production domain |
| Scan | opens the right product in store mode |
| Store mode | assistant works there; the mode persists across products |
| Back online | favourites and cart kept |
| Scan statistics | scans counted in the admin |
| Deactivated label | shows its explanation page, and works again once reactivated |
| Price change in admin | shown in both modes; the original price was restored afterwards |
| In-app scanner on a real iPhone | works after the compatibility fix |
| Manual reference entry | works |

**Gemini:** "Tester Gemini" gives HTTP 200 in 384 ms; a live answer was received in AI mode; the Vercel logs show
`mode=ia key=present gemini=called answeredBy=ia`.

**Database:** `sslmode=verify-full`, with no new PostgreSQL SSL warning in the latest deployment's logs.

**Problems found during deployment, and how they were resolved:**

| Problem | Root cause | Resolution |
|---|---|---|
| Assistant in "Mode démo" in production | The deployment had no `GEMINI_API_KEY` at runtime, so Gemini was never called. Code verified; fixed with a Redeploy. | Environment fixed and redeployed. A safe log line per question and `/admin/diagnostic` were added (`ac7b3ee`). |
| Repeated pg "SECURITY WARNING" | `sslmode=require` is ambiguous in pg 8 and weaker in pg 9 | `DATABASE_URL` now uses `sslmode=verify-full` (same checks as before, now explicit); guide updated |
| Insufficient production diagnostics | No log when the key was missing | Per-question log line and an admin diagnostic page, with no secrets in either (`ac7b3ee`) |
| Duplicate anonymous sessions | A question sent while the first page-view beacon was in flight created a second session id | The assistant waits for in-flight beacons (at most 1.5 s); covered by an e2e test (`ac7b3ee`) |
| In-app scanner failed on iPhone Safari | It relied only on `BarcodeDetector`, which Safari does not provide | jsQR fallback loaded on demand, camera cleanup, preview centered (`0083be3`, `d22921e`) |

**Automated regression after the iPhone scanner fix:** done. After `0083be3`, the full production suite passed twice (230 pass, 0 failed)
and the scanner specs passed 70/70 three times. After `d22921e`, it passed twice (231) with the scanner specs at 75/75. After `8c5346d`, 232 pass on the clean pass.
No further automated run is required. Running the same specs in the WebKit engine is optional (it needs `npx playwright install webkit`); the
real iPhone test covered it.

**Verdict:** every point of the brief's definition of done has been checked on the production site, and there is no known blocking issue. The MVP is ready for a business
demonstration (`docs/PRESENTATION.md`).

## Technical debt and optional improvements

**No mandatory item is open.** The points below are known and documented. None of them blocks the demonstration.

**Technical debt (worth handling before real customers):**
1. **Rate limiting in memory** (`src/lib/rate-limit.ts`): each Vercel instance counts separately. Use a shared store (Upstash/Redis) before real traffic.
2. **Vulnerabilities:** `npm audit` reports 3 high-severity findings in Prisma's CLI (`prisma` → `@prisma/config` → `effect`, a ReDoS). They are development tooling only;
   the fix is Prisma 8 (still a release candidate on 2026-12-14). Upgrade once it is stable.
3. **Flaky e2e tests:** they wait for the home page's `load` event, which depends on Unsplash's CDN. They timed out 3 times, never because of the
   change under test. Fix: wait for `domcontentloaded`.
4. **WebKit is not in the automated suite:** the installed build does not match Playwright 1.66. iPhone behaviour is validated by hand.
5. **Unknown product URLs** answer with status 200 and `noindex`. This is Next's documented behaviour with Cache Components; a true 404 would cost a
   database query in the proxy on every product page.
6. **Analytics sessions:** only the assistant waits for in-flight beacons. Two beacons sent at the same instant on a first visit can still create two
   sessions (seen in development only, where React runs effects twice).

**Content and configuration (owner side):**
- **Photos:** 10 of 80 products keep a neutral placeholder (no free photo of the right type without a visible brand). Shop photos would replace them.
- **Gemini key:** on the free tier, Google may throttle the assistant (it then falls back to demo mode and says so) and use the questions. A paid key is
  advised for presentations and real use.
- **Arabic:** prepared (frame dictionary, RTL layout), not switched on. The translations need a native speaker's review.
- **Orders list:** `/admin/commandes` remains to be checked on the production site.

**Optional improvements (after the demo validation):**
- The home page LCP on slow 4G is 3.96 s (0.87 s on 4G). Going further would mean dropping the font's width axis, which is a design change.
- Switch Arabic on (language per URL, translated pages and catalogue).
- The real systems (Shopify/ERP catalogue, real stock, policies, payment, delivery) and the pilot proposed in `docs/PRESENTATION.md`. These are out of scope for the
  demo (brief §12).

## Phone-first redesign (2026-12-15, owner request)
**Method:** the Unslop audit (`.claude/skills/unslop`). The direction was approved by the owner:
- **Product:** the demo shop of Boncoin du Bricolage, used by families in Agadir.
- **Character:** practical, warm, straight-talking.
- **World:** the store aisle, with shelf labels and price tags.
- **Moments:** the product photo with its price tag, and the home photo with its markers.
- **Signature:** the yellow losange, reserved for price tags and in-store information.

Boncoin's colours, typeface and demo labels are kept. Tranches, in order: A → B → D → C → E → F.

### 2026-12-15 · Redesign A: phone purchase flow
- **Product page:** below `lg`, a bar fixed above the bottom navigation ("Achat rapide": title, chosen variant, price and quantity, then "Ajouter au
  panier", which becomes "Voir le panier" once added). It shows while the buy row cannot be tapped (off screen, or hidden under the sticky header or the bottom
  navigation) and steps aside when it can. It shares the panel's state, so it adds exactly the chosen variant and quantity.
- **Cart:** the same bar ("Commander": total, item count, then "Passer commande", or "Articles à ajuster" when the order is blocked).
- **Shared component:** `StickyActionBar` and `useOutOfView` (`src/components/ui/sticky-action-bar.tsx`). The bar is portalled to the end of `<body>`, so it
  is a top-level landmark outside `<main>`. While it shows, `<html data-buybar>` lifts the comparison tray and the end of the footer above it.
- **Tests:**
  - new `tests/e2e/mobile-buy.spec.ts`: the bar is visible on arrival; it stays while the row peeks under the navigation; it steps aside once the row
    can be tapped; it adds `v_bc0034_02` × 2 after choosing Noir and quantity 2; it never covers the navigation; the cart bar leads to checkout;
  - 6 existing locators scoped to `<main>`, so the duplicated action does not trip strict mode.
- **Code review:** 2 findings, fixed: strict-mode duplicates in existing specs, and the bar hiding while the row was still under the navigation (the observer now
  ignores the header and bottom areas).
- **Results:** lint 0 (vendored `.claude/**` skills are now excluded from ESLint), typecheck pass, unit 150/150, `npm run test:e2e:prod` ×2: 234 pass,
  0 failed, 0 server errors.

### 2026-12-15 · Redesign B: compact product cards
- **Card:** photo, title, one quiet spec line, then price and stock. The "brand · category" line and the "Comparer" link under each card are gone.
- **Compare:** a round icon on the photo, under the favourite heart. It keeps a 44 px target and the accessible name "Comparer : <title>" or "Comparé : <title>",
  and it turns navy with a check once selected. The fifth-product refusal note now shows over the photo (`role="status"`).
- **Spec line:** `cardSpec()` (`src/lib/catalog/card-spec.ts`) keeps only the key specs the title does not already say, at most two, joined with commas.
  It compares whole terms ("60 cm" is not in "160 cm") with spaces normalised. Examples: "Réfrigérateur combiné 340 L No Frost" → "Classe A+";
  "Réfrigérateur rétro 260 L" → no line.
- **Card height on a phone:** about 420 px before, 351–379 px after.
- **Code review:** 1 finding, fixed: substring matching dropped real specs ("60 cm" in "160 cm"). Unit tests now cover it.
- **Results:** lint 0, typecheck pass, unit 153/153 (new `card-spec.test.ts`), `npm run test:e2e:prod` ×2: 234 pass, 0 failed, 0 server errors (the comparison
  specs exercise the new icon).

### 2026-12-15 · Redesign D: product page
- **Actions:** one primary row (quantity, then "Ajouter au panier"), then "Enregistrer" and "Comparer" side by side at equal width. Before, they were a heart in the row
  plus a full-width compare button under the panel. Products without a sellable variant keep both buttons.
- **Specs:** the first 6 rows are shown, and the rest, with the reference, sits in a native `<details>` ("Voir toutes les caractéristiques (N)"), which works without JavaScript.
- **Page height:** the fridge page on a phone goes from 5,988 to 5,675 px before unfolding.
- **Not done, on purpose:**
  - Swipe gallery: 0 of the 70 products with photos have more than one, so it would be dead code. It is kept for when the shop supplies photo sets.
  - Folding the assistant notice: it is already one short line, and it is the privacy notice a shopper needs before sending a question (Gemini,
    possible errors, question sent to Google).
- **Tests:** new e2e for the folded specs (hidden rows, unfolding, the reference inside).
- **Code review:** 1 finding, fixed: the compare button was missing for products without variants.
- **Results:** lint 0, typecheck pass, unit 153/153, `npm run test:e2e:prod` ×2: 236 pass, 0 failed, 0 server errors.

### 2026-12-15 · Redesign C: home page
- **Phone rails:** "Par pièce", "Vos projets" and the "Un salon qui change" products are now horizontal rails on phones (grids from md/lg), like "Nos rayons" and "Nouveautés".
  `CollectionTiles` takes an opt-in `rail` prop, so `/pieces`, an index, keeps every collection visible in a grid.
- **Decor story photo:** 4:3 below lg (4:5 kept on desktop).
- **Hero search suggestions:** one line that scrolls sideways on phones, with chips raised from 36 to 44 px (the touch-target rule). `min-w-0` on the grid columns that hold
  these rows prevents sideways page scrolling, checked at 320 and 360 px.
- **Home height on a phone:** 9,165 → 6,464 px (−30%). Desktop layout is unchanged, with 0 overflow.
- **Tests:** new e2e on phones. The 5 home sections are rails (items side by side, more to swipe, no page overflow), and `/pieces` has no rail.
- **Code review:** 2 findings, fixed: the rail leaked into `/pieces`, and grid items lacked `min-w-0`.
- **Results:** lint 0, typecheck pass, unit 153/153, `npm run test:e2e:prod` ×2: 237 pass, 0 failed, 0 server errors.

### 2026-12-15 · Redesign E: footer on phones
- **Fold:** below md, "Rayons" and "Découvrir" fold into native `<details>` with 44 px link rows. These links are already in the bottom bar and the category sheet.
  From md, they stay open as columns. The hidden twin is `display:none`, so it is never read twice.
- **Always visible:** the demo notice and "Le magasin" (address, phone numbers with 44 px targets on phones, "Infos pratiques").
- **Footer height on a phone:** about 2.5 screens before, 760 px after (1,124 px with "Rayons" open).
- **Home:** the "Voir et toucher avant d'acheter" block now runs straight into the footer. A `-mb-24` on its wrapper cancels the footer's top margin, so there is no light band
  (checked on the production build: 0 px; other pages keep their 96 px margin).
- **Tests:** new phone e2e. The lists are folded and unfold on tap with 44 px links, the store stays visible, and the store block meets the footer with no gap.
- **Code review:** 0 findings.
- **Results:** lint 0, typecheck pass, unit 153/153, `npm run test:e2e:prod` ×2: 238 pass, 0 failed, 0 server errors.

### 2026-12-15 · Redesign F: consistency pass, and the result of the redesign
- **Spacing:** no off-scale values. The few pixel values are container widths, table minimum widths and the 18 px badge, and the half steps only appear inside small controls.
- **Radius:** loading skeletons use `--radius-control` (they used a raw `rounded` of the same 4 px). Bottom sheets use a new `--radius-sheet` token (10 px), which replaces a raw
  `rounded-t-[10px]`.
- **Yellow:** the cart and favourites count badges move to navy with white figures and a paper ring. The design system reserves yellow for promo tags, the store badge and the
  losange, and "a count" is none of these. All other yellow uses are price, discount, store or brand moments.
- **`DESIGN_SYSTEM.md`:** updated with the sheet radius, the badge rule, the current product card, and the phone patterns (sticky action bar, rails, folds, one primary action).
- **Final audit (production build):** 10 pages at 360/390/768/1440, with no horizontal overflow. Phone page heights before → after the redesign:

| Page | Before | After |
|---|---|---|
| Home | 9,165 px | 6,006 px (−34%) |
| Category | 2,654 px | 2,155 px (−19%) |
| Search | 3,127 px | 2,629 px (−16%) |
| Product | 5,988 px | 5,316 px (−11%) |
| Cart | 2,108 px | 1,830 px (−13%) |
| Scanner | 2,147 px | 1,788 px (−17%) |

- **Code review:** 0 findings.
- **Results:**
  - lint 0, typecheck pass, unit 153/153;
  - `npm run test:e2e:prod` pass 2: 238 pass, 0 failed, 0 server errors;
  - pass 1: 237 pass and 1 timeout while a page waited for Unsplash photos (the known flaky pattern; the test then passed 20/20 with `--repeat-each=10`).

