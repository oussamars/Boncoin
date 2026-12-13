import type { Metadata } from "next";
import { Listing } from "@/components/listing/listing";

export const metadata: Metadata = { title: "Promotions", alternates: { canonical: "/promotions" } };

export default function PromotionsPage({ searchParams }: PageProps<"/promotions">) {
  return (
    <Listing
      title="Promotions"
      description="Uniquement des réductions réelles du catalogue de démonstration : l'ancien prix affiché est le prix pratiqué avant la remise."
      crumbs={[{ href: "/promotions", label: "Promotions" }]}
      query={{ onlyDiscounted: true }}
      searchParams={searchParams}
      emptyMessage="Aucune promotion en cours."
    />
  );
}
