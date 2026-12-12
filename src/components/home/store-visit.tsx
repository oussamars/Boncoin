import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import type { StoreData } from "@/lib/catalog/types";
import { Container } from "@/components/ui/container";
import { buttonClass } from "@/components/ui/button";

export function StoreVisit({ store }: { store: StoreData }) {
  const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Boncoin du Bricolage, ${store.address}, ${store.city}`)}`;
  return (
    <section aria-labelledby="store-title" className="bg-navy text-white">
      <Container className="grid gap-10 py-14 lg:grid-cols-12 lg:py-20">
        <div className="lg:col-span-6">
          <h2 id="store-title" className="type-h2 flex items-center gap-3">
            <span aria-hidden className="losange text-[0.9rem]" />
            Voir et toucher avant d&apos;acheter
          </h2>
          <p className="mt-4 max-w-lg text-[1.0625rem] text-white/85">
            Comparez en ligne, puis venez voir les produits au magasin de Tassila. Nos conseillers vous aident à choisir.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={maps} target="_blank" rel="noopener noreferrer" className={buttonClass("yellow", "lg")}>
              Itinéraire
            </a>
            <Link href="/store" className={buttonClass("secondary", "lg", "border-white text-white hover:bg-white hover:text-navy")}>
              Infos pratiques
            </Link>
          </div>
        </div>
        <address className="grid gap-6 not-italic sm:grid-cols-2 lg:col-span-6 lg:self-end">
          <div className="flex gap-3">
            <MapPin aria-hidden className="mt-0.5 shrink-0 text-yellow" size={22} />
            <p className="text-[1.0625rem]">
              <span className="font-semibold">{store.name}</span>
              <br />
              {store.address}
              <br />
              {store.city}
            </p>
          </div>
          <div className="flex gap-3">
            <Phone aria-hidden className="mt-0.5 shrink-0 text-yellow" size={22} />
            <div className="text-[1.0625rem]">
              {store.phones.map((p) => (
                <p key={p}>
                  <a href={`tel:${p.replace(/\s/g, "")}`} className="underline-offset-4 hover:underline">{p}</a>
                </p>
              ))}
              <p className="mt-1 text-sm text-white/70">Horaires : à confirmer auprès du magasin.</p>
            </div>
          </div>
        </address>
      </Container>
    </section>
  );
}
