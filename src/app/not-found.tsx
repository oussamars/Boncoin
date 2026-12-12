import Link from "next/link";
import { SearchField } from "@/components/layout/search-field";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { ShopChrome } from "@/components/layout/shop-chrome";

/** Root level: also catches unmatched URLs, which sit outside the (shop) layout, so it brings the shop frame. */
export default function NotFound() {
  return (
    <ShopChrome>
    <Container className="py-16 lg:py-24">
      <span aria-hidden className="losange text-[1.25rem]" />
      <h1 className="type-h1 mt-4">Cette page n&apos;existe pas</h1>
      <p className="mt-3 max-w-xl text-[1.0625rem] text-muted">Le lien est peut-être ancien, ou le produit n&apos;est plus au catalogue. Essayez une recherche :</p>
      <SearchField className="mt-6 max-w-xl" id="not-found-search" />
      <Link href="/" className={buttonClass("secondary", "md", "mt-6")}>Retour à l&apos;accueil</Link>
    </Container>
    </ShopChrome>
  );
}
