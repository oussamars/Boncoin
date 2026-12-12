import type { ProductCardData } from "@/lib/catalog/types";
import { ProductCard } from "./product-card";

/** Product list. The hidden h2 keeps heading levels in order (page h1 → list h2 → card h3). */
export function ProductGrid({ products, priorityCount = 0, label = "Produits" }: { products: ProductCardData[]; priorityCount?: number; label?: string }) {
  return (
    <section aria-labelledby="product-grid-title">
      <h2 id="product-grid-title" className="sr-only">{label}</h2>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-6 xl:gap-y-12">
        {products.map((p, i) => (
          <li key={p.id} className="flex">
            <ProductCard product={p} priority={i < priorityCount} />
          </li>
        ))}
      </ul>
    </section>
  );
}
