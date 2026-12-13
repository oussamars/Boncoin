import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { getImageCredits } from "@/lib/catalog/queries";
import images from "../../../../prisma/seed-data/images.json";

export const metadata: Metadata = { title: "Crédits photos" };

type Prov = { author?: string; authorUrl?: string; pageUrl?: string; license?: string };

export default async function CreditsPage() {
  const rows = await getImageCredits();
  const editorial = [
    ...Object.entries(images.editorial).map(([k, v]) => ({ label: k === "hero" ? "Image d'accueil" : k, prov: v.provenance as Prov })),
    ...Object.entries(images.collections).map(([k, v]) => ({ label: `Collection : ${k}`, prov: (v as { provenance: Prov }).provenance })),
  ];
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/credits", label: "Crédits photos" }]} />
      <h1 className="type-h1 mt-4">Crédits photos</h1>
      <p className="mt-3 max-w-2xl text-muted">
        Les photos sont des images d&apos;illustration issues d&apos;Unsplash, utilisées selon la{" "}
        <a href="https://unsplash.com/license" className="underline underline-offset-2" target="_blank" rel="noopener noreferrer">licence Unsplash</a>.
        Elles montrent des types de produits, pas les articles réels du magasin.
      </p>
      <div className="relative mt-8 overflow-x-auto">
        <table className="w-full min-w-[560px] text-start text-[0.9375rem]">
          <thead className="border-b border-line text-muted">
            <tr><th scope="col" className="py-2 font-medium">Utilisée pour</th><th scope="col" className="py-2 font-medium">Photographe</th><th scope="col" className="py-2 font-medium">Source</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {editorial.map((e) => (
              <tr key={e.label}><td className="py-2">{e.label}</td><td className="py-2">{e.prov.author}</td><td className="py-2"><a href={e.prov.pageUrl} className="text-navy underline underline-offset-2" target="_blank" rel="noopener noreferrer">Unsplash</a></td></tr>
            ))}
            {rows.map((r) => (
              <tr key={r.slug}>
                <td className="py-2"><Link href={`/products/${r.slug}`} className="hover:underline underline-offset-2">{r.title}</Link></td>
                <td className="py-2">{r.credit?.author}</td>
                <td className="py-2"><a href={r.credit?.pageUrl} className="text-navy underline underline-offset-2" target="_blank" rel="noopener noreferrer">Unsplash</a></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Container>
  );
}
