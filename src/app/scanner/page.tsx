import type { Metadata } from "next";
import { Suspense } from "react";
import { Camera, Search, TriangleAlert } from "lucide-react";
import { z } from "zod";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { QrScanner } from "./qr-scanner";
import { ReferenceForm } from "./reference-form";

export const metadata: Metadata = { title: "Scanner une étiquette", robots: { index: false } };

export default function ScannerPage({ searchParams }: PageProps<"/scanner">) {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/scanner", label: "Scanner" }]} />
      <h1 className="type-h1 mt-4">Scanner une étiquette</h1>
      <Suspense fallback={null}>
        <LabelProblem searchParams={searchParams} />
      </Suspense>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-(--radius-frame) bg-sand p-6">
          <Camera aria-hidden className="text-navy" size={28} />
          <h2 className="type-h3 mt-3">Avec l&apos;appareil photo</h2>
          <p className="mt-2 text-muted">
            Visez le QR code de l&apos;étiquette avec l&apos;appareil photo habituel du téléphone : la fiche du produit s&apos;ouvre directement, sans application à
            installer. Vous pouvez aussi scanner ici.
          </p>
          <QrScanner />
        </section>
        <section>
          <h2 className="type-h3">Ou saisissez la référence</h2>
          <p className="mt-2 text-muted">
            La référence est imprimée sous le prix (par exemple BC-0034). Le code à 6 caractères écrit sous le QR code fonctionne aussi.
          </p>
          <ReferenceForm />
        </section>
      </div>
    </Container>
  );
}

const problemSchema = z.object({
  etat: z.enum(["inconnu", "inactif"]),
  code: z
    .string()
    .regex(/^[A-Z0-9-]{1,20}$/)
    .optional()
    .catch(undefined),
});

/** Where /q/CODE sends an unknown or retired label: say what happened, then offer search and manual entry. */
async function LabelProblem({ searchParams }: { searchParams: PageProps<"/scanner">["searchParams"] }) {
  const parsed = problemSchema.safeParse(await searchParams);
  if (!parsed.success) return null;
  const { etat, code } = parsed.data;
  return (
    <div role="alert" className="mt-6 rounded-(--radius-frame) border border-line bg-white p-5">
      <p className="flex items-center gap-2 font-semibold">
        <TriangleAlert aria-hidden size={20} className="shrink-0 text-danger" />
        {etat === "inactif" ? "Cette étiquette n'est plus active" : "Ce code ne correspond à aucun produit"}
      </p>
      <p className="mt-2 text-[0.9375rem] text-muted">
        {etat === "inactif"
          ? `L'étiquette${code ? ` ${code}` : ""} a été retirée ou remplacée. Recherchez le produit par son nom, ou demandez à un vendeur.`
          : `${code ? `Le code ${code} n'est associé à aucune étiquette. ` : ""}Vérifiez les caractères, ou recherchez le produit par son nom.`}
      </p>
      <form action="/search" className="mt-4 flex flex-wrap gap-3">
        <label htmlFor="fallback-q" className="sr-only">
          Rechercher un produit
        </label>
        <input
          id="fallback-q"
          name="q"
          required
          maxLength={100}
          placeholder="Ex. : réfrigérateur 450 L"
          className="h-12 min-w-0 flex-1 basis-56 rounded-(--radius-control) border border-line bg-white px-4 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
        />
        <button type="submit" className={buttonClass("primary", "lg")}>
          <Search aria-hidden size={20} />
          Rechercher
        </button>
      </form>
    </div>
  );
}
