# ADR-002: In-process search engine over a cached catalog snapshot

Status: accepted (2026-12-12)

## Context
Search is a core differentiator: French synonyms, Darija transliterations and Arabic script (frigo / thlaja / ثلاجة),
typos ("refrigirateur"), SKU lookups, budget phrases ("moins de 5000 dh") and capacities ("9 kg", "6l").
The demo catalog has under 100 products; the real one may have a few thousand.

## Decision
A pure TypeScript engine in `src/lib/search/`:
1. `normalize()`: lowercase, strip accents, unify punctuation and units, Arabic-script normalisation.
2. `parseQuery()`: extracts budget (`moins de / max / < / entre … et …`, `dh|mad|dhs`), capacities (`kg`, `l`, `cm`, `w`)
   and SKU patterns into structured filters, which the UI shows as removable chips.
3. Synonym expansion from a curated dictionary (FR ↔ Darija ↔ Arabic ↔ English loanwords).
4. Scoring: exact SKU/title > token prefix matches > synonyms > fuzzy (Damerau-Levenshtein ≤ 1–2 by token length) >
   category/brand fields, with a boost for in-stock items.
5. Index built from a `'use cache'` catalog snapshot (invalidated by the `catalog` tag).

## Why not Postgres FTS/pg_trgm now
French stemming doesn't cover Darija, and SQL ranking is harder to unit-test. In-process search over
a few thousand items is well within the latency budget. **Scale-up path:** move candidate retrieval to
`pg_trgm` + `unaccent` with the same parser and ranking.

## Consequences
Deterministic, fully unit-tested, no external service. Memory use grows with catalog size (fine up to ~10k SKUs).
