import Link from "next/link";
import { GitCompareArrows, MapPin, MessageCircleQuestion } from "lucide-react";
import { Frame } from "@/components/ui/frame";
import { hasPriceRange } from "@/lib/catalog/compare";
import type { ProductCardData, ProductDetailData } from "@/lib/catalog/types";
import { formatPrice } from "@/lib/money";
import { getStoreMode } from "@/lib/store-mode";
import { AssistanceRequest } from "./assistance-request";

/** Close models to compare with, on sale in the shop (demo stock): the next one up first, then similar prices. */
function compareCandidates(product: ProductDetailData) {
  const seen = new Set([product.id]);
  const out: ProductCardData[] = [];
  for (const p of [product.upgrade, ...product.similar]) {
    if (!p || seen.has(p.id) || p.stock.status === "out") continue;
    seen.add(p.id);
    out.push(p);
  }
  return out.slice(0, 3);
}

/**
 * Store-mode block on the product page: where to look in the shop (indicative zone, marked as such) and
 * one-tap comparisons with close models. Renders nothing online.
 */
export async function StorePanel({ product }: { product: ProductDetailData }) {
  const store = await getStoreMode();
  if (!store) return null;
  const candidates = compareCandidates(product);
  const exact = !hasPriceRange(product);
  return (
    <section aria-labelledby="en-magasin" className="mt-6 rounded-(--radius-frame) border border-line bg-white p-4">
      <h2 id="en-magasin" className="flex items-center gap-2 text-[1.0625rem] font-semibold">
        <span aria-hidden className="losange shrink-0" />
        En magasin à {store.city}
      </h2>
      {product.location && (
        <p className="mt-3 flex gap-2.5 text-[0.9375rem]">
          <MapPin aria-hidden size={20} className="mt-0.5 shrink-0 text-navy" />
          <span>
            {product.location.verified ? "Rayon" : "Zone indicative"} : <strong className="font-semibold">{product.location.zone}</strong>
            {!product.location.verified && <span className="block text-sm text-muted">Repère de démonstration, non vérifié : un vendeur peut vous orienter.</span>}
          </span>
        </p>
      )}
      {candidates.length > 0 && (
        <>
          <h3 className="mt-4 text-[0.9375rem] font-semibold">Comparer avec un modèle proche</h3>
          <ul className="mt-2 divide-y divide-line">
            {candidates.map((p) => {
              const gap = exact && !hasPriceRange(p) ? p.priceMinor - product.priceMinor : null;
              return (
                <li key={p.id} className="flex items-center gap-3 py-2.5">
                  <Frame image={p.image} label={p.title} sizes="48px" ratio="1/1" className="w-12 shrink-0" />
                  <div className="min-w-0 flex-1 text-[0.9375rem]">
                    <p className="line-clamp-2 leading-snug font-medium">{p.title}</p>
                    <p className="text-sm text-muted tabular-nums">
                      {hasPriceRange(p) && "À partir de "}
                      {formatPrice(p.priceMinor)}
                      {gap !== null && gap !== 0 && ` (${gap < 0 ? "−" : "+"}${formatPrice(Math.abs(gap))})`}
                    </p>
                  </div>
                  <Link
                    href={`/compare?ids=${product.id},${p.id}`}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-(--radius-control) border border-ink px-3 text-sm font-semibold hover:bg-sand"
                  >
                    <GitCompareArrows aria-hidden size={16} />
                    Comparer<span className="sr-only"> avec {p.title}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <a
        href="#assistant"
        className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-(--radius-control) border border-ink px-3 text-sm font-semibold hover:bg-sand"
      >
        <MessageCircleQuestion aria-hidden size={16} />
        Poser une question sur ce produit
      </a>
      <AssistanceRequest productId={product.id} productTitle={product.title} />
      <p className="mt-3 text-sm text-muted">Votre panier et vos favoris vous suivent : vous pouvez aussi finir plus tard, en ligne.</p>
    </section>
  );
}
