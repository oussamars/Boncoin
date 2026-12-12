import type { Metadata } from "next";
import { Listing } from "@/components/listing/listing";

export const metadata: Metadata = { title: "Nouveautés", alternates: { canonical: "/nouveautes" } };

export default function NewArrivalsPage({ searchParams }: PageProps<"/nouveautes">) {
  return (
    <Listing
      title="Nouveautés"
      description="Les derniers produits arrivés au catalogue."
      crumbs={[{ href: "/nouveautes", label: "Nouveautés" }]}
      query={{ onlyNew: true }}
      searchParams={searchParams}
      emptyMessage="Pas de nouveauté en ce moment."
    />
  );
}
