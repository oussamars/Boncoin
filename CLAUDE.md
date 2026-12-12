@AGENTS.md

# Boncoin du Bricolage — Maison (MVP)

Demo platform for Boncoin du Bricolage (Tassila, Agadir): **one Next.js app, one catalog, two shopping contexts**:
online e-commerce and in-store QR mode (`/q/[code]` → product page with `?mode=store`).
The source of truth for scope is `BONCOIN_PROJECT_BRIEF_V2.md`. Progress lives in `IMPLEMENTATION_PLAN.md`,
visual rules in `DESIGN_SYSTEM.md`, architecture decisions in `docs/adr/`.

## Non-negotiables
- **Honesty.** Every demo product is `isDemo: true` and the UI says so ("Produit de démonstration" / "Photo d'illustration").
  Never invent reviews, ratings, analytics, stock claims, delivery/payment/warranty policies, real model numbers or brand endorsements.
  The live Shopify store and real company contacts are never written to or messaged.
- **No dead controls.** Every button works, or is visibly disabled with a reason. Loading, empty and error states are required.
- **Money** is integer minor units (centimes), currency MAD, formatted by `formatPrice()` in `src/lib/money.ts`. Never use floats for money.
- **Server is authoritative** for price and stock (cart, checkout and AI tools all re-read the DB).
- **French-first copy**, sentence case, plain verbs. No English UI labels. No ALL-CAPS labels.
- Store mode is presentation only: never use `mode=store` for authorization or pricing.

## Stack (verified versions)
Next.js 16.5 (App Router, `cacheComponents: true`, Turbopack) · React 19.3 · TypeScript 5.9 · Tailwind CSS 4.3 ·
Prisma 7.10 (`prisma-client` generator → `src/generated/prisma`, `@prisma/adapter-pg`) · PostgreSQL 17 (Docker, port 5433) ·
Zod 4 · lucide-react icons · Vitest 4 (unit) · Playwright 1.66 (e2e).

**This Next.js has breaking changes vs. older training data.** Read `node_modules/next/dist/docs/` before using an API.
Key points: Cache Components is on — DB reads go through `'use cache'` + `cacheTag()` functions in `src/lib/catalog/`,
or are wrapped in `<Suspense>`. Runtime APIs (`cookies()`, `searchParams`, `params`) must sit under `<Suspense>`.
Mutations call `updateTag()` (server actions) or `revalidateTag(tag, 'max')`. Middleware is now `proxy.ts`.

## Layout
```
src/app/            routes (storefront at root, /admin later)
src/components/     ui/ (primitives) · layout/ · product/ · home/
src/lib/catalog/    repository interface + Prisma implementation + cached queries (only place that talks to Prisma for catalog)
src/lib/search/     normalisation, synonyms, query parser, ranking (pure TS, unit tested)
src/lib/            money, db client, utils
prisma/             schema, migrations, seed (data in prisma/seed-data/)
public/images/      local brand/editorial assets; product photos are Unsplash (see docs/IMAGE_CREDITS)
tests/unit, tests/e2e
```

## Commands
```
docker compose up -d          # Postgres on localhost:5433
npm run db:migrate            # prisma migrate dev
npm run db:seed               # reset demo catalog
npm run dev                   # http://localhost:3000
npm run lint && npm run typecheck && npm test
npm run test:e2e              # Playwright against the dev server (quick feedback)
npm run test:e2e:prod         # build + next start on :3100: the reference run for milestones
```

## Conventions
- Server Components by default; `'use client'` only for interaction (search box, favorites, gallery, drawers).
- Catalog access only via `src/lib/catalog/*` (repository pattern so Shopify/ERP can replace the demo DB later).
- Validate all external input with Zod (route handlers, server actions, search params).
- Design tokens only (Tailwind theme in `src/app/globals.css`); no raw hex in components.
- Accessibility floor: semantic HTML, labels, visible focus, ≥44px touch targets, `prefers-reduced-motion`, contrast ≥ 4.5:1.
- After each milestone: lint, typecheck, unit + e2e tests, Playwright screenshots at 360/390/768/1440, `/code-review`; record evidence in `IMPLEMENTATION_PLAN.md`.

## Gotchas (verified)
- New route folders are sometimes missed by the Turbopack watcher: restart `npm run dev` if a fresh route 404s.
- A dev server running for hours bloats (GBs of RSS) and makes many e2e tests time out at once: restart it before debugging broad failures.
- Unknown slugs render `not-found.tsx` with HTTP 200 + noindex (streamed). A true 404 needs a `proxy.ts` check.
- `page.evaluate` with a function fails under tsx (`__name is not defined`): pass a string or use a `.mjs` script.
- Sticky cells inside an `overflow-x-auto` wrapper leak page overflow unless the wrapper is `relative`.
- Photos: never pick one showing a real brand name or logo; a placeholder is better than a misleading photo.
- Demo IDs are deterministic (`src/lib/ids.ts`: `p_bc0034`, `v_bc0034_std`, `c_<slug>`…) and survive reseeds; validate IDs with `idSchema`.
  After `npm run db:seed`, restart a running `next start` so `'use cache'` entries are not served stale.
- Every public route handler and server action calls `limitRequest()` (`src/lib/rate-limit.ts`, in-memory, single instance).
  E2E tests that send many requests to a bucket (login, checkout) must send their own `x-forwarded-for`.
- Playwright cannot import the generated Prisma client (ESM-only): e2e tests read the database with plain SQL via `tests/e2e/db.ts`.
- A server action must not `redirect()` to a route handler (e.g. `/q/CODE`): the client router gets stuck. Share the logic instead (`openLabel`).
- Storefront routes live in `src/app/(shop)/` (its layout brings the shop frame); `/admin` has its own. The root `not-found.tsx` wraps `ShopChrome`.
- Client components using `usePathname`/`useSearchParams` in layouts must sit under `<Suspense>`, or dynamic pages fail at request time.
- Admin e2e tests need `ADMIN_PASSWORD` in the environment (skipped otherwise); stress them with `--workers=1`.
- `tests/e2e/a11y.spec.ts` fails on any axe violation above "minor": add new pages to its list.
- React resets an uncontrolled form after every server action: keep typed values via `defaultValue` from the action state,
  never controlled radios (they desync), and tamper with hidden fields on a fresh page in tests.
- Next's route announcer is `role="alert"`: target a field's own message by id in tests.

## Workflow (applies to every session)
- **Incremental.** Split work into tranches and small tasks; finish, test and verify each task before starting the next.
  Never build on top of failing tests or known critical bugs: fix them first.
- **Verify for real.** Unit tests for logic; Playwright for every frontend change (inspect the actual UI at 360/390/768/1440,
  exercise the customer interaction). A feature is done only when it genuinely works, not when it looks done.
- **Use the installed skills** when relevant (ui-ux-pro-max, react-best-practices, web-design-guidelines, frontend-design,
  superpowers, playwright, context7) and review/improve the UI as you go. Keep the app consistent.
- **Plan upkeep.** Keep `IMPLEMENTATION_PLAN.md` current: completed, in-progress and remaining tasks, plus evidence.
- **Autonomy.** No approval needed between tasks once the previous one is implemented and tested. Decide routine technical and
  design questions yourself when consistent with the brief. Ask only for important business, architecture, cost or design decisions.
- **Blockers.** If something needs the user (install, command, credentials, external service, access), say exactly what to do.
  Never fake an implementation or claim something works to get around a blocker.
- **Simplicity.** Quality over speed and quantity; no overengineering.
- **Commits are made by the user.** Do not commit or push. After each completed milestone or task, give the user the
  exact `git add` file list (never `.env`, caches, generated files), a conventional commit message, and the push command.
- **Progress reports.** Keep the user informed: what was completed, decisions taken, what remains.

## Project skills
`.claude/skills/`: `ui-ux-pro-max` (design data/search), `react-best-practices`, `web-design-guidelines`.
Plugins (project scope): frontend-design, playwright, context7, superpowers. Built-in `/code-review` and `/simplify` replace the code-review/code-simplifier plugins.
