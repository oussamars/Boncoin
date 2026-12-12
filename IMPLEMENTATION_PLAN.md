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
| code-review / code-simplifier plugins | — | — | **Skipped on purpose**: the built-in `/code-review` and `/simplify` skills cover them, and the brief asks to avoid duplicate tools |

Skills were copied after source review instead of running `npx skills add`, to avoid running a third-party installer
and to install only the three named skills. Playwright browsers for the test suite: `npx playwright install chromium`.

## Key decisions (details in `docs/adr/`)
1. **Single Next.js 16 app** (App Router, Cache Components) + Prisma 7 + PostgreSQL 17 via Docker. No extra services. (ADR-001)
2. **Catalog repository layer** (`src/lib/catalog`): pages never import Prisma directly, so the catalog can later be backed by Shopify/ERP. (ADR-001)
3. **Search = in-process TypeScript engine** over a cached catalog snapshot: normalisation, French/Darija synonyms, typo tolerance, budget/capacity parsing. Pure and unit tested; pg_trgm is the documented scale-up path. (ADR-002)
4. **Product photos from Unsplash API**, rendered from Unsplash's CDN with a custom loader (compliant with the API's hotlinking rule) and credited; marked "Photo d'illustration". (ADR-003)
5. **Stable QR codes** `BC-XXXXXX` map to product IDs (not slugs) and resolve server-side with temporary (307) redirects. (Phase 3)
6. **Prisma 7 (stable) rather than Prisma 8**: Prisma 8 is still a release candidate.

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

## Phase 2: Search, filters, comparison, favorites ☐
- Search engine (normalise, synonyms FR/Darija/Arabic script, fuzzy, SKU, budget/capacity parsing, ranking) + unit test matrix from brief §6.
- `/search` with URL-persisted filters, sort, mobile filter drawer, active-filter chips, counts, clear-all, no-results guidance.
- Autocomplete (≥2 chars, debounced, keyboard listbox, categories + products + recent searches).
- Category-specific facets (price, availability, brand, colour, material, capacity, energy, size).
- Favorites + compare (localStorage, 2–4 items, same-category alignment, highlighted differences); room/project collections.
- **Acceptance:** "frigo", "refrigirateur", "frigo moins de 5000 dh", "machine a laver 9 kg", "mraya", "jacuzzi", "air fryer 6l", "BC-0001" all return correct results; p95 < 300 ms locally (measured).

## Phase 3: QR codes and in-store mode ☐
- `QRCode` admin (generate, PNG/SVG download, printable label, remap, deactivate); `/q/[code]` → scan event → 307 to `/products/slug?mode=store&qr=…`.
- Store-mode UI (banner, emphasis changes, mode switch, persistence across browsing); unknown or inactive code → helpful fallback.
- Scan analytics without IP or fingerprint (anonymous short-lived session id).
- **Acceptance:** real phone scan of a printed code; slug change keeps the QR working; cart and favorites preserved across mode switch.

## Phase 4: AI shopping assistant ☐
- Tool-based assistant (search, specs, compare, related, availability) with structured outputs, product cards linked by ID.
- Gemini adapter via env key (server only); labelled rule-based "Mode démo" fallback; rate limiting; prompt-injection hardening.
- **Acceptance:** FR/Darija questions, budget, missing specs, out of stock, injection, API failure, no-key fallback; zero invented items.

## Phase 5: Cart, demo checkout, admin, analytics, polish ☐
- Server-validated cart; guest demo checkout (pickup or delivery form); transactional demo order; confirmation page.
- Admin auth (server-side sessions), product CRUD, price/stock, images, QR, analytics (real demo events only).
- Responsive and accessibility audit, performance pass, e2e definition-of-done flow, deployed HTTPS preview, presentation script.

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
