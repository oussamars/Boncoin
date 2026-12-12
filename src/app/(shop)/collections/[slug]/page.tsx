import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Listing, ListingSkeleton } from "@/components/listing/listing";
import { getCollection, getCollections } from "@/lib/catalog/queries";

export async function generateStaticParams() {
  return (await getCollections()).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const c = await getCollection((await params).slug);
  if (!c) notFound();
  return { title: c.title, description: c.description, alternates: { canonical: `/collections/${c.slug}` } };
}

export default function CollectionPage({ params, searchParams }: PageProps<"/collections/[slug]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CollectionContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CollectionContent({ params, searchParams }: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const [collection, all] = await Promise.all([getCollection(slug), getCollections()]);
  if (!collection) notFound();
  const siblings = all.filter((c) => c.kind === collection.kind);
  return (
    <Listing
      title={collection.title}
      description={collection.description}
      crumbs={[
        { href: "/pieces", label: collection.kind === "ROOM" ? "Par pièce" : "Projets" },
        { href: `/collections/${collection.slug}`, label: collection.title },
      ]}
      chips={siblings.map((c) => ({ href: `/collections/${c.slug}`, label: c.title, count: c.productCount, active: c.slug === collection.slug }))}
      query={{ collectionSlug: collection.slug }}
      searchParams={searchParams}
    />
  );
}
