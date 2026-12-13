import { householdFor } from "@/lib/assistant/understand";
import Link from "next/link";
import type { ProductDetailData } from "@/lib/catalog/types";
import { formatAttributeValue } from "@/lib/catalog/attributes";
import { Frame } from "@/components/ui/frame";
import { Price } from "@/components/ui/price";
import { StockLine } from "@/components/ui/stock-line";

/** Decision support: the same few criteria side by side, read from structured attributes. */
export function FridgeGuide({ fridges }: { fridges: ProductDetailData[] }) {
  const rows: { label: string; value: (p: ProductDetailData) => string }[] = [
    { label: "Pour qui", value: (p) => familyFit(Number(p.attributes.capacityL ?? 0)) },
    { label: "No Frost", value: (p) => (p.attributes.noFrost === true ? "Oui, sans givre" : p.attributes.noFrost === false ? "Non, à dégivrer" : "Non communiqué") },
    { label: "Classe énergétique", value: (p) => formatAttributeValue("energyClass", p.attributes.energyClass) ?? "Non communiquée" },
    { label: "Largeur", value: (p) => formatAttributeValue("widthCm", p.attributes.widthCm) ?? "Non communiquée" },
  ];
  return (
    <div className="relative -mx-4 overflow-x-auto px-4 no-scrollbar sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
      <table className="w-full min-w-[640px] border-collapse text-start">
        <caption className="sr-only">Comparatif des réfrigérateurs du catalogue de démonstration</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky start-0 z-10 w-[18%] bg-paper pb-4 pe-2 align-bottom text-sm font-medium text-muted">Capacité</th>
            {fridges.map((p) => (
              <th key={p.id} scope="col" className="w-[20.5%] px-2 pb-4 align-top font-normal first-of-type:ps-0">
                <Link href={`/products/${p.slug}`} className="group block">
                  <Frame image={p.image} label={p.title} ratio="4/5" sizes="(min-width: 768px) 200px, 120px" className="mb-3" />
                  <span className="type-price block text-[2rem] leading-none text-navy">{String(p.attributes.capacityL)}&nbsp;L</span>
                  <span className="mt-1.5 block text-[0.9375rem] leading-snug font-semibold group-hover:underline underline-offset-4">{p.title}</span>
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-[0.9375rem]">
          {rows.map((r) => (
            <tr key={r.label} className="border-t border-line">
              <th scope="row" className="sticky start-0 z-10 bg-paper py-3 pe-2 font-medium text-muted">{r.label}</th>
              {fridges.map((p) => (
                <td key={p.id} className="px-2 py-3">
                  <bdi>{r.value(p)}</bdi>
                </td>
              ))}
            </tr>
          ))}
          <tr className="border-t border-line">
            <th scope="row" className="sticky start-0 z-10 bg-paper py-4 pe-2 font-medium text-muted">Prix</th>
            {fridges.map((p) => (
              <td key={p.id} className="px-2 py-4 align-top">
                <Price priceMinor={p.priceMinor} maxPriceMinor={p.maxPriceMinor} compareAtMinor={p.compareAtMinor} />
                <StockLine stock={p.stock} className="mt-1 text-[0.8125rem]!" />
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Indicative household size from capacity (shared rule of thumb, also used by the assistant). */
function familyFit(liters: number): string {
  return liters ? householdFor("fridge", liters) : "Non communiqué";
}
