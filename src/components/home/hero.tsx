import Link from "next/link";
import Image from "next/image";
import type { CatalogImage, ProductDetailData } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/money";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";

export interface Hotspot {
  product: ProductDetailData;
  /** Position on the photo, in % of width/height. */
  x: number;
  y: number;
}

const tries = [
  { q: "frigo", label: "frigo" },
  { q: "mraya", label: "mraya" },
  { q: "jacuzzi", label: "jacuzzi" },
  { q: "air fryer", label: "air fryer" },
];

export function Hero({ image, hotspots }: { image: CatalogImage | null; hotspots: Hotspot[] }) {
  return (
    <section aria-labelledby="hero-title" className="mx-auto grid max-w-[1360px] px-4 pt-6 sm:px-6 lg:grid-cols-12 lg:grid-rows-[1fr_auto] lg:gap-x-10 lg:px-10 lg:pt-12">
      {/* DOM order = phone order (headline, photo, text): focus and reading order match what is on screen.
          On desktop the photo spans both rows on the right; the two text blocks stack at the bottom left. */}
      <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:self-end">
        <h1 id="hero-title" className="type-display text-ink">
          Tout pour votre maison
        </h1>
        <p className="mt-4 flex flex-wrap gap-x-3 text-[1.375rem] leading-tight font-semibold lg:mt-6 lg:text-[1.75rem]" style={{ fontVariationSettings: '"opsz" 48, "wdth" 90' }}>
          <Link href="/categories/bricolage" className="underline decoration-yellow decoration-[3px] underline-offset-[6px] hover:decoration-navy">Construire.</Link>
          <Link href="/categories/electromenager" className="underline decoration-yellow decoration-[3px] underline-offset-[6px] hover:decoration-navy">Équiper.</Link>
          <Link href="/categories/decoration" className="underline decoration-yellow decoration-[3px] underline-offset-[6px] hover:decoration-navy">Décorer.</Link>
        </p>
      </div>

      <HeroFigure image={image} hotspots={hotspots} />

      <div className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:pb-4">
        <p className="mt-4 max-w-md text-[1.0625rem] text-muted lg:mt-6">
          Décoration, électroménager, cuisine, salle de bain et jardin : tout le magasin de Tassila, à parcourir et comparer avant de venir.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/categories/decoration" className={buttonClass("primary", "lg")}>
            Découvrir la décoration
          </Link>
          <Link href="/categories/electromenager" className={buttonClass("secondary", "lg")}>
            Voir l&apos;électroménager
          </Link>
        </div>
        {/* Phones: one line that scrolls sideways instead of wrapping into a second block. */}
        <div className="-mx-4 mt-6 flex items-center gap-2 overflow-x-auto px-4 pb-1 text-sm no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <span className="shrink-0 text-muted">Essayez la recherche :</span>
          {tries.map((t) => (
            <Link key={t.q} href={`/search?q=${encodeURIComponent(t.q)}`} className="inline-flex min-h-11 shrink-0 items-center rounded-(--radius-control) border border-line bg-white px-3 font-medium hover:border-ink">
              {t.label}
            </Link>
          ))}
        </div>
      </div>

    </section>
  );
}

function HeroFigure({ image, hotspots }: { image: CatalogImage | null; hotspots: Hotspot[] }) {
  return (
  <figure className="max-lg:mt-5 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
    <div className="relative aspect-[4/3] overflow-hidden rounded-(--radius-frame) bg-sand">
      {image && (
        <Image
            src={image.url}
            alt={image.alt}
            fill
            preload
            loading="eager"
            fetchPriority="high"
            // LCP image: true slot widths (never upscaled), weight kept down by quality: about 110 KB on phones instead of 218 KB.
            quality={45}
            sizes="(min-width: 1024px) 58vw, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)"
            className="object-cover"
          />
      )}
      {hotspots.map((h) => {
        const left = h.x > 60;
        return (
          <Link
            key={h.product.id}
            href={`/products/${h.product.slug}`}
            style={{ left: `${h.x}%`, top: `${h.y}%` }}
            className="group/spot absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
          >
            <span aria-hidden className="flex size-7 items-center justify-center rounded-full bg-paper/90 shadow-pop transition-transform group-hover/spot:scale-110 motion-reduce:transition-none">
              <span className="losange text-[0.7rem] outline-2 outline-ink" />
            </span>
            <span
              className={cx(
                "pointer-events-none absolute top-1/2 w-max max-w-56 -translate-y-1/2 rounded-(--radius-control) bg-paper px-3 py-2 text-start opacity-0 shadow-pop transition-opacity group-hover/spot:opacity-100 group-focus-visible/spot:opacity-100 max-md:hidden",
                left ? "right-12" : "left-12",
              )}
            >
              <span className="block text-sm leading-tight font-semibold text-ink">{h.product.title}</span>
              <span className="type-price mt-1 block text-[0.9375rem] text-ink">
                {h.product.maxPriceMinor > h.product.priceMinor ? "dès " : ""}
                {formatPrice(h.product.priceMinor)}
              </span>
            </span>
            <span className="sr-only">
              {h.product.title}, {formatPrice(h.product.priceMinor)}
            </span>
          </Link>
        );
      })}
    </div>
    <figcaption className="mt-2 text-[0.8125rem] text-muted">
      Touchez les étiquettes pour voir des produits du catalogue dans le même esprit (similaires, pas identiques).
      {image?.credit?.author && (
        <>
          {" "}Image : <a href={image.credit.pageUrl} className="underline underline-offset-2 hover:text-ink" rel="noopener noreferrer" target="_blank">{image.credit.author}</a> / Unsplash.
        </>
      )}
    </figcaption>
  </figure>
  );
}
