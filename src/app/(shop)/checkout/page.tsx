import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { getStore } from "@/lib/catalog/queries";
import { CheckoutView } from "./checkout-view";

export const metadata: Metadata = { title: "Commande", robots: { index: false } };

export default async function CheckoutPage() {
  const store = await getStore();
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/cart", label: "Panier" }, { href: "/checkout", label: "Commande" }]} />
      <h1 className="type-h1 mt-4">Commande</h1>
      <p className="mt-3 max-w-2xl rounded-(--radius-control) border-s-4 border-yellow bg-white px-4 py-3 text-[0.9375rem]">
        <strong>Commande de démonstration.</strong> Aucun paiement, aucune préparation et aucun message ne sont envoyés. Vous pouvez saisir des coordonnées
        fictives : elles restent dans la base de démonstration.
      </p>
      <CheckoutView store={store ? { name: store.name, address: `${store.address}, ${store.city}` } : null} />
    </Container>
  );
}
