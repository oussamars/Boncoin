import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/session";
import { formatPrice } from "@/lib/money";
import { listDemoOrders } from "@/lib/orders/admin";
import { formatPhone } from "@/lib/orders/form";

export const metadata: Metadata = { title: "Commandes" };

export default function OrdersPage({ searchParams }: PageProps<"/admin/commandes">) {
  return (
    <Suspense fallback={<p className="text-muted">Chargement des commandes…</p>}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

const when = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(d);

function pageHref(q: string, page: number) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/commandes?${qs}` : "/admin/commandes";
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/commandes">["searchParams"] }) {
  await requireAdmin("/admin/commandes");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 60) : "";
  const asked = typeof sp.page === "string" ? Number.parseInt(sp.page, 10) : 1;
  const { total, orders, pages, page } = await listDemoOrders({ q, page: Number.isFinite(asked) ? asked : 1 });

  return (
    <>
      <h1 className="type-h2">Commandes de démonstration</h1>
      <p className="mt-1 max-w-3xl text-[0.9375rem] text-muted">
        Commandes passées sur la boutique de démonstration : rien n&apos;est payé, préparé ni livré. Les coordonnées saisies par le client ne sont visibles qu&apos;ici.
      </p>

      <form action="/admin/commandes" className="mt-6 flex max-w-xl flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-56">
          <label htmlFor="q" className="block font-medium">
            Rechercher
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            maxLength={60}
            placeholder="Référence, nom ou téléphone"
            className="mt-1 h-11 w-full rounded-(--radius-control) border border-line bg-white px-3 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
          />
        </div>
        <button type="submit" className={buttonClass("secondary", "md")}>
          <Search aria-hidden size={18} />
          Rechercher
        </button>
      </form>

      <p className="mt-6 text-[0.9375rem]" role="status">
        {total === 0
          ? q
            ? "Aucune commande ne correspond à cette recherche."
            : "Aucune commande pour l'instant : elles apparaissent ici dès qu'un client valide une commande de démonstration."
          : `${total} commande${total > 1 ? "s" : ""}${q ? " trouvée" + (total > 1 ? "s" : "") : ""}, de la plus récente à la plus ancienne.`}
      </p>

      {orders.length > 0 && (
        <ul className="mt-3 space-y-3">
          {orders.map((o) => {
            const count = o.items.reduce((s, i) => s + i.quantity, 0);
            return (
              <li key={o.id} className="rounded-(--radius-frame) border border-line bg-white">
                <details className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 p-4 marker:hidden [&::-webkit-details-marker]:hidden">
                    <span className="font-semibold">{o.reference}</span>
                    <span className="text-[0.9375rem] text-muted">{when(o.createdAt)}</span>
                    <span className="text-[0.9375rem]">{o.fulfillment === "PICKUP" ? "Retrait en magasin" : "Livraison"}</span>
                    <span className="text-[0.9375rem]">
                      {count} article{count > 1 ? "s" : ""}
                    </span>
                    {o.status === "DEMO_CANCELLED" && <span className="text-[0.9375rem] text-danger">Annulée</span>}
                    <span className="ms-auto font-semibold tabular-nums" dir="ltr">
                      {formatPrice(o.totalMinor)}
                    </span>
                    <span className="w-full text-sm text-navy underline underline-offset-4 group-open:hidden">Voir le détail</span>
                  </summary>
                  <div className="grid gap-6 border-t border-line p-4 lg:grid-cols-[1fr_18rem]">
                    {/* Phones: one line per item (a 4-column table does not fit). */}
                    <ul className="divide-y divide-line text-[0.9375rem] sm:hidden">
                      {o.items.map((i) => (
                        <li key={i.id} className="py-2">
                          <p>{i.product ? <Link href={`/products/${i.product.slug}`} className="underline-offset-4 hover:underline">{i.title}</Link> : i.title}</p>
                          <p className="text-sm text-muted">{i.sku}</p>
                          <p className="mt-1 flex justify-between gap-3 tabular-nums">
                            <span dir="ltr">
                              {i.quantity} × {formatPrice(i.unitPriceMinor)}
                            </span>
                            <span dir="ltr" className="font-medium">
                              {formatPrice(i.lineTotalMinor)}
                            </span>
                          </p>
                        </li>
                      ))}
                      <li className="flex justify-between gap-3 pt-2 font-semibold">
                        <span>Total</span>
                        <span dir="ltr" className="tabular-nums">
                          {formatPrice(o.totalMinor)}
                        </span>
                      </li>
                    </ul>
                    <div className="overflow-x-auto max-sm:hidden">
                      <table className="w-full text-[0.9375rem]">
                        <caption className="sr-only">Articles de la commande {o.reference}</caption>
                        <thead>
                          <tr className="text-start text-sm text-muted">
                            <th scope="col" className="pb-2 text-start font-medium">Article</th>
                            <th scope="col" className="pb-2 text-end font-medium">Quantité</th>
                            <th scope="col" className="pb-2 text-end font-medium">Prix unitaire</th>
                            <th scope="col" className="pb-2 text-end font-medium">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {o.items.map((i) => (
                            <tr key={i.id}>
                              <td className="py-2 pe-3">
                                {i.product ? (
                                  <Link href={`/products/${i.product.slug}`} className="underline-offset-4 hover:underline">
                                    {i.title}
                                  </Link>
                                ) : (
                                  i.title
                                )}
                                <span className="block text-sm text-muted">{i.sku}</span>
                              </td>
                              <td className="py-2 text-end tabular-nums">{i.quantity}</td>
                              <td className="py-2 text-end tabular-nums" dir="ltr">
                                {formatPrice(i.unitPriceMinor)}
                              </td>
                              <td className="py-2 text-end tabular-nums" dir="ltr">
                                {formatPrice(i.lineTotalMinor)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-line font-semibold">
                            <td colSpan={3} className="pt-2 text-end">
                              Total (prix au moment de la commande)
                            </td>
                            <td className="pt-2 text-end tabular-nums" dir="ltr">
                              {formatPrice(o.totalMinor)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                    <dl className="space-y-2 text-[0.9375rem]">
                      <div>
                        <dt className="text-sm text-muted">Client</dt>
                        <dd>{o.customerName}</dd>
                      </div>
                      <div>
                        <dt className="text-sm text-muted">Téléphone</dt>
                        <dd dir="ltr" className="text-start">
                          {formatPhone(o.customerPhone)}
                        </dd>
                      </div>
                      {o.customerEmail && (
                        <div>
                          <dt className="text-sm text-muted">E-mail</dt>
                          <dd className="break-all">{o.customerEmail}</dd>
                        </div>
                      )}
                      <div>
                        <dt className="text-sm text-muted">{o.fulfillment === "PICKUP" ? "Retrait" : "Adresse de livraison"}</dt>
                        <dd>{o.fulfillment === "PICKUP" ? "Au magasin de Tassila (démonstration)" : [o.addressLine, o.city].filter(Boolean).join(", ")}</dd>
                      </div>
                    </dl>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}

      {pages > 1 && (
        <nav aria-label="Pages de commandes" className="mt-6 flex items-center gap-4 text-[0.9375rem]">
          {page > 1 ? (
            <Link href={pageHref(q, page - 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">
              Plus récentes
            </Link>
          ) : null}
          <span className="text-muted">
            Page {page} sur {pages}
          </span>
          {page < pages ? (
            <Link href={pageHref(q, page + 1)} className="inline-flex min-h-11 items-center underline underline-offset-4">
              Plus anciennes
            </Link>
          ) : null}
        </nav>
      )}
    </>
  );
}
