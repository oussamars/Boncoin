import type { Metadata } from "next";
import { CollectionTiles } from "@/components/home/collection-tiles";
import { SectionHeader } from "@/components/home/section-header";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { getCollections } from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Par pièce et par projet", alternates: { canonical: "/pieces" } };

export default async function RoomsPage() {
  const [rooms, projects] = await Promise.all([getCollections("ROOM"), getCollections("PROJECT")]);
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/pieces", label: "Par pièce" }]} />
      <h1 className="type-h1 mt-4">Par pièce et par projet</h1>
      <p className="mt-3 max-w-2xl text-[1.0625rem] text-muted">Partez de la pièce ou du projet : nous rassemblons les produits qui vont ensemble.</p>
      <section className="mt-10">
        <SectionHeader id="pieces" title="Les pièces" />
        <CollectionTiles collections={rooms} />
      </section>
      <section className="mt-16">
        <SectionHeader id="projets" title="Les projets" />
        <CollectionTiles collections={projects} variant="project" />
      </section>
    </Container>
  );
}
