import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { FavoritesView } from "./favorites-view";

export const metadata: Metadata = { title: "Mes favoris" };

export default function FavoritesPage() {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/favorites", label: "Favoris" }]} />
      <h1 className="type-h1 mt-4">Mes favoris</h1>
      <FavoritesView />
    </Container>
  );
}
