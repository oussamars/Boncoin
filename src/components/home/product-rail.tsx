import type { ProductCardData } from "@/lib/catalog/types";
import { ProductCard } from "@/components/product/product-card";

/** Horizontal scroll on mobile, grid on desktop. */
export function ProductRail({ products }: { products: ProductCardData[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 sm:scroll-px-6 md:scroll-px-0 snap-mandatory gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 xl:gap-6">
      {products.map((p) => (
        <li key={p.id} className="flex w-[46%] shrink-0 snap-start xs:w-[44%] sm:w-[31%] md:w-auto">
          <ProductCard product={p} sizes="(min-width: 768px) 24vw, (min-width: 640px) calc((100vw - 48px) * 0.31), (min-width: 400px) calc((100vw - 32px) * 0.44), calc((100vw - 32px) * 0.46)" />
        </li>
      ))}
    </ul>
  );
}
