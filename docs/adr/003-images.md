# ADR-003: Product and editorial imagery from Unsplash, credited and labelled

Status: accepted (2026-12-12), chosen by the project owner.

## Context
The brief requires premium imagery, licensed sources, recorded provenance, and no scraping of competitor or Boncoin
assets. No approved store photography exists yet.

## Decision
- Photos are selected with the official Unsplash API (`UNSPLASH_ACCESS_KEY`, server and scripts only) by a curation
  script (`scripts/images/`) that saves candidates. A person (or Claude, from visual contact sheets) picks
  the photo that matches each product type.
- Following the Unsplash API guidelines, images are **hotlinked** from `images.unsplash.com` (a stable CDN) through a custom
  `next/image` loader that uses Unsplash's own resizing parameters. The download endpoint is called once when a
  photo is selected, and the photographer is credited ("Photo : Name / Unsplash") in the gallery and on `/credits`.
- `ProductImage.provenance` stores: source, photo id, photographer name and profile URL, page URL, license.
- The UI marks every product photo "Photo d'illustration": it shows the product *type*, not the exact demo item.

## Consequences
Swapping in Boncoin's own photos later only changes `ProductImage.url` and provenance (local `/images/...` paths are
handled by the default loader).
