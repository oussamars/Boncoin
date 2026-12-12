import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Listing, ListingSkeleton } from "@/components/listing/listing";
import { getCategories, getCategory } from "@/lib/catalog/queries";

export async function generateStaticParams() {
  const tops = await getCategories();
  return tops.flatMap((c) => [{ slug: c.slug }, ...c.children.map((ch) => ({ slug: ch.slug }))]);
}

export async function generateMetadata({ params }: PageProps<"/categories/[slug]">): Promise<Metadata> {
  const category = await getCategory((await params).slug);
  if (!category) notFound();
  return {
    title: category.name,
    description: category.description ?? `${category.name} : ${category.productCount} produits au catalogue de démonstration.`,
    alternates: { canonical: `/categories/${category.slug}` },
  };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/categories/[slug]">) {
  return (
    <Suspense fallback={<ListingSkeleton />}>
      <CategoryContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function CategoryContent({ params, searchParams }: PageProps<"/categories/[slug]">) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();

  // A subcategory shows its siblings as chips; a top-level category shows its children.
  const parent = category.parent ? await getCategory(category.parent.slug) : null;
  const chipSource = parent ?? category;
  const chips = [
    { href: `/categories/${chipSource.slug}`, label: "Tout", count: chipSource.productCount, active: !category.parent },
    ...chipSource.children
      .filter((c) => c.productCount > 0)
      .map((c) => ({ href: `/categories/${c.slug}`, label: c.name, count: c.productCount, active: c.slug === category.slug })),
  ];

  return (
    <Listing
      title={category.name}
      description={category.description ?? parent?.description}
      crumbs={[
        ...(category.parent ? [{ href: `/categories/${category.parent.slug}`, label: category.parent.name }] : []),
        { href: `/categories/${category.slug}`, label: category.name },
      ]}
      chips={chips}
      query={{ categorySlug: category.slug }}
      filterable={{ categorySlug: category.slug, basePath: `/categories/${category.slug}` }}
      searchParams={searchParams}
      note={
        category.isPro && !category.parent ? (
          <p className="mt-3 text-sm text-muted">Une sélection réduite pour la démonstration : le magasin propose un assortiment bien plus large.</p>
        ) : null
      }
    />
  );
}
