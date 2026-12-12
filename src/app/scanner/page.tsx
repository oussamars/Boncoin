import type { Metadata } from "next";
import { Camera } from "lucide-react";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { ReferenceForm } from "./reference-form";

export const metadata: Metadata = { title: "Scanner une étiquette" };

export default function ScannerPage() {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/scanner", label: "Scanner" }]} />
      <h1 className="type-h1 mt-4">Scanner une étiquette</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section className="rounded-(--radius-frame) bg-sand p-6">
          <Camera aria-hidden className="text-navy" size={28} />
          <h2 className="type-h3 mt-3">Avec l&apos;appareil photo du téléphone</h2>
          <p className="mt-2 text-muted">
            Visez le QR code de l&apos;étiquette avec l&apos;appareil photo habituel : la fiche du produit s&apos;ouvre directement, sans application à installer.
          </p>
        </section>
        <section>
          <h2 className="type-h3">Ou saisissez la référence</h2>
          <p className="mt-2 text-muted">Elle est imprimée sous le prix, par exemple BC-0034.</p>
          <ReferenceForm />
        </section>
      </div>
    </Container>
  );
}
