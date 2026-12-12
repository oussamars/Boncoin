# ADR-001: One Next.js application with a catalog repository layer

Status: accepted (2026-12-12)

## Context
The brief asks for one deployable app serving online shopping and in-store QR mode from a single catalog, an
extensible base for a future sales-rep app, and a possible later move to Shopify or an ERP as the source of truth.

## Decision
- Next.js 16 App Router with Cache Components, TypeScript, Tailwind 4. Server Components render the catalog (SEO, fast);
  client components only for interaction.
- PostgreSQL 17 + Prisma 7 (driver adapter `@prisma/adapter-pg`). Local DB runs in Docker on port 5433.
- All catalog reads go through `src/lib/catalog` (repository interface + Prisma implementation + `'use cache'`
  wrappers tagged `catalog`, `product:<id>` and `category:<slug>`). Admin writes call `updateTag()` so both
  modes reflect changes immediately.
- Money is stored as integer centimes (`priceMinor`), currency `MAD`.
- Product IDs are stable (`cuid`); slugs can change. QR codes reference product IDs.
- Category-specific attributes live in `Product.attributes` (JSON) and are validated by typed definitions in
  `src/lib/catalog/attributes.ts` (unit, label, kind, filterable), with `null` meaning unknown.

## Consequences
- No microservices; one deploy target (e.g. Vercel + Neon/Postgres).
- Builds need DB access (prerendering reads the catalog).
- A future Shopify Storefront-API repository can implement the same interface.
