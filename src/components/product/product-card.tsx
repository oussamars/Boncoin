import Link from "next/link";
import type { ProductCardData } from "@/lib/catalog/types";
import { Frame } from "@/components/ui/frame";
import { Price } from "@/components/ui/price";
import { StockLine } from "@/components/ui/stock-line";
import { Tag } from "@/components/ui/tag";
import { CompareButton } from "./compare-button";
import { FavoriteButton } from "./favorite-button";

interface ProductCardProps {
  product: ProductCardData;
  sizes?: string;
  priority?: boolean;
  /** Preserve store mode when browsing from an in-store page (Phase 3). */
  hrefSuffix?: string;
}

export function ProductCard({ product, sizes = "(min-width: 1200px) 22vw, (min-width: 768px) 30vw, 46vw", priority, hrefSuffix = "" }: ProductCardProps) {
  const href = `/products/${product.slug}${hrefSuffix}`;
  const discounted = !!product.compareAtMinor && product.compareAtMinor > product.priceMinor;
  return (
    <article className="group relative flex w-full flex-col">
      <div className="relative">
        <Link href={href} tabIndex={-1} aria-hidden className="block">
          <Frame
            image={product.image}
            label={product.title}
            sizes={sizes}
            priority={priority}
            imgClassName="transition-transform duration-500 ease-(--ease-out-soft) group-hover:scale-[1.03] motion-reduce:transition-none"
          />
        </Link>
        <div className="pointer-events-none absolute top-2 left-2 flex flex-col items-start gap-1">
          {product.isNew && <Tag tone="new">Nouveau</Tag>}
          {discounted && <Tag tone="promo">Promo</Tag>}
        </div>
        <FavoriteButton productId={product.id} title={product.title} className="absolute top-1.5 right-1.5 z-10" />
      </div>
      <div className="flex flex-1 flex-col gap-1.5 pt-3">
        <p className="text-[0.8125rem] text-muted">
          {product.brand ? `${product.brand} · ` : ""}
          {product.category.name}
        </p>
        <h3 className="text-[0.9375rem] leading-snug font-semibold sm:text-base">
          <Link href={href} className="line-clamp-2 underline-offset-4 after:absolute after:inset-0 after:content-[''] group-hover:underline">
            {product.title}
          </Link>
        </h3>
        {product.summary && <p className="line-clamp-1 text-[0.8125rem] text-muted">{product.summary}</p>}
        <div className="mt-auto flex flex-col gap-1 pt-1.5">
          <Price priceMinor={product.priceMinor} maxPriceMinor={product.maxPriceMinor} compareAtMinor={product.compareAtMinor} />
          <StockLine stock={product.stock} className="text-[0.8125rem]!" />
        </div>
        <CompareButton productId={product.id} title={product.title} className="-mb-2" />
      </div>
    </article>
  );
}
