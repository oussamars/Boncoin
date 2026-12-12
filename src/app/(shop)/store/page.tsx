import type { Metadata } from "next";
import { MapPin, Phone } from "lucide-react";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getStore } from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Le magasin", alternates: { canonical: "/store" } };

export default async function StorePage() {
  const store = await getStore();
  const maps = store ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Boncoin du Bricolage, ${store.address}, ${store.city}`)}` : null;
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/store", label: "Le magasin" }]} />
      <h1 className="type-h1 mt-4">Le magasin de Tassila</h1>
      <p className="mt-3 max-w-2xl text-[1.0625rem] text-muted">
        Outillage, électroménager, cuisine, salle de bain et décoration : venez voir les produits et demander conseil sur place.
      </p>
      {store ? (
        <div className="mt-10 grid gap-10 lg:grid-cols-2">
          <address className="space-y-6 not-italic">
            <div className="flex gap-3">
              <MapPin aria-hidden className="mt-1 shrink-0 text-navy" size={22} />
              <p className="text-[1.0625rem]">
                <span className="font-semibold">{store.name}</span><br />{store.address}<br />{store.city}
              </p>
            </div>
            <div className="flex gap-3">
              <Phone aria-hidden className="mt-1 shrink-0 text-navy" size={22} />
              <div className="text-[1.0625rem]">
                {store.phones.map((p) => (
                  <p key={p}><a href={`tel:${p.replace(/\s/g, "")}`} className="font-semibold underline-offset-4 hover:underline">{p}</a></p>
                ))}
              </div>
            </div>
            {maps && <a href={maps} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg")}>Ouvrir l&apos;itinéraire</a>}
          </address>
          <div className="rounded-(--radius-frame) bg-sand p-6">
            <h2 className="type-h3">À confirmer avec le magasin</h2>
            <p className="mt-2 text-muted">
              Ces informations ne sont pas encore vérifiées et ne sont donc pas affichées : horaires d&apos;ouverture, plan des rayons, conditions de livraison et d&apos;installation, moyens de paiement.
            </p>
            <p className="mt-4 text-sm text-muted">Adresse et téléphones : conditions générales du site officiel boncoindubricolage.com.</p>
          </div>
        </div>
      ) : (
        <p className="mt-8 text-muted">Informations du magasin indisponibles.</p>
      )}
    </Container>
  );
}
