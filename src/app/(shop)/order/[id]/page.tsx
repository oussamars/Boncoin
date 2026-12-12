import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { CircleCheck } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { getStore } from "@/lib/catalog/queries";
import { idSchema } from "@/lib/ids";
import { formatPrice } from "@/lib/money";
import { ORDERS_COOKIE, rememberedOrders } from "@/lib/orders/device";
import { formatPhone } from "@/lib/orders/form";
import { getDemoOrder } from "@/lib/orders/read";

export const metadata: Metadata = { title: "Commande de démonstration", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/order/[id]">) {
  return (
    <Container className="pt-8 pb-6 lg:pt-12">
      <Suspense fallback={<div aria-busy className="h-72 animate-pulse rounded-(--radius-frame) bg-sand motion-reduce:animate-none" />}>
        <Order params={params} />
      </Suspense>
    </Container>
  );
}

/** Shown only on the device that placed the order: the page carries contact details. */
async function Order({ params }: { params: PageProps<"/order/[id]">["params"] }) {
  const { id } = await params;
  const mine = rememberedOrders((await cookies()).get(ORDERS_COOKIE)?.value);
  const order = idSchema.safeParse(id).success && mine.includes(id) ? await getDemoOrder(id) : null;
  if (!order)
    return (
      <div className="max-w-xl">
        <h1 className="type-h1">Commande introuvable</h1>
        <p className="mt-3 text-muted">
          Une commande ne s&apos;affiche que sur l&apos;appareil qui l&apos;a passée. Le lien est peut-être incomplet, ou la base de démonstration a été
          réinitialisée.
        </p>
        <Link href="/" className={buttonClass("primary", "md", "mt-6")}>
          Retour à l&apos;accueil
        </Link>
      </div>
    );
  const store = order.fulfillment === "PICKUP" ? await getStore() : null;
  const count = order.items.reduce((n, i) => n + i.quantity, 0);
  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <CircleCheck aria-hidden size={40} className="text-success" strokeWidth={1.75} />
        <h1 className="type-h1 mt-3">Commande de démonstration enregistrée</h1>
        <p className="mt-3 text-[1.0625rem]">
          Merci {order.customerName}. Référence : <strong className="font-mono tracking-wider">{order.reference}</strong>
        </p>
        <p className="mt-4 max-w-2xl rounded-(--radius-control) border-l-4 border-yellow bg-white px-4 py-3 text-[0.9375rem]">
          Cette commande est fictive : aucun paiement n&apos;a été pris, rien ne sera préparé ni livré, et aucun SMS ni e-mail n&apos;est envoyé. Le stock
          de démonstration a été mis à jour.
        </p>
        <dl className="mt-6 grid gap-4 text-[0.9375rem] sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Réception</dt>
            <dd className="mt-1 text-muted">
              {order.fulfillment === "PICKUP" ? (
                <>
                  Retrait au magasin
                  {store && (
                    <>
                      <br />
                      {store.name}, {store.address}, {store.city}
                    </>
                  )}
                </>
              ) : (
                <>
                  Livraison (frais et délai à confirmer)
                  <br />
                  {order.addressLine}, {order.city}
                </>
              )}
            </dd>
          </div>
          <div>
            <dt className="font-semibold">Contact</dt>
            <dd className="mt-1 text-muted tabular-nums">
              {formatPhone(order.customerPhone)}
              {order.customerEmail && (
                <>
                  <br />
                  {order.customerEmail}
                </>
              )}
            </dd>
          </div>
        </dl>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className={buttonClass("primary", "md")}>
            Continuer mes achats
          </Link>
        </div>
      </div>
      <section aria-labelledby="order-items" className="lg:col-span-5">
        <div className="rounded-(--radius-frame) bg-sand p-5">
          <h2 id="order-items" className="type-h3">
            Articles ({count})
          </h2>
          <ul className="mt-3 divide-y divide-sand-deep">
            {order.items.map((i) => (
              <li key={i.id} className="flex gap-3 py-2.5 text-[0.9375rem]">
                <span className="min-w-0 flex-1">
                  {i.product?.status === "ACTIVE" ? (
                    <Link href={`/products/${i.product.slug}`} className="underline-offset-4 hover:underline">
                      {i.title}
                    </Link>
                  ) : (
                    i.title
                  )}
                  <span className="block text-sm text-muted tabular-nums">
                    {i.quantity} × {formatPrice(i.unitPriceMinor)} · Réf. {i.sku}
                  </span>
                </span>
                <span className="font-semibold tabular-nums">{formatPrice(i.lineTotalMinor)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex justify-between border-t border-sand-deep pt-3 text-lg font-bold">
            <span>Total articles</span>
            <span className="type-price">{formatPrice(order.totalMinor)}</span>
          </div>
          <p className="mt-2 text-sm text-muted">Prix au moment de la commande.</p>
        </div>
      </section>
    </div>
  );
}
