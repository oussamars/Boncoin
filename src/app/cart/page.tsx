import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/listing/breadcrumbs";
import { Container } from "@/components/ui/container";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Panier" };

export default function CartPage() {
  return (
    <Container className="pt-5 lg:pt-8">
      <Breadcrumbs items={[{ href: "/cart", label: "Panier" }]} />
      <h1 className="type-h1 mt-4">Panier</h1>
      <CartView />
    </Container>
  );
}
