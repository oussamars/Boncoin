import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cx } from "@/components/ui/cx";
import { requireAdmin } from "@/lib/admin/session";
import { getAnalytics } from "@/lib/analytics/queries";
import { parsePeriod, PERIODS, type Counts } from "@/lib/analytics/summary";
import { formatPrice } from "@/lib/money";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Statistiques" };

const n = (v: number) => new Intl.NumberFormat("fr-FR").format(v).replace(/ /g, " ");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v > 1 ? many : one}`;
const date = (d: Date) => new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" }).format(d);

export default function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  return (
    <Suspense fallback={<p className="text-muted">Calcul des statistiques…</p>}>
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}

async function Dashboard({ searchParams }: { searchParams: PageProps<"/admin/analytics">["searchParams"] }) {
  await requireAdmin("/admin/analytics");
  const period = parsePeriod((await searchParams).periode);
  const a = await getAnalytics(period.ms);
  const empty = a.events === 0 && a.orders.count === 0;

  return (
    <>
      <h1 className="type-h2">Statistiques</h1>
      <p className="mt-1 max-w-3xl text-[0.9375rem] text-muted">
        Comptes réels enregistrés par cette démonstration, y compris vos propres essais et les tests automatiques. Une session est un appareil jusqu&apos;à
        30 minutes sans activité : ce n&apos;est pas une personne. Aucune vente n&apos;est attribuée à un scan, et aucune donnée de contact n&apos;est
        utilisée ici.
      </p>

      <nav aria-label="Période" className="mt-5 flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={`/admin/analytics?periode=${p.key}`}
            aria-current={p.key === period.key ? "page" : undefined}
            className={cx(
              "inline-flex min-h-11 items-center rounded-(--radius-control) border px-4 text-[0.9375rem] font-medium",
              p.key === period.key ? "border-navy bg-navy text-white" : "border-line bg-white hover:border-ink",
            )}
          >
            {p.label}
          </Link>
        ))}
      </nav>
      <p className="mt-3 text-sm text-muted">
        {a.firstEventAt ? `Premier événement enregistré : ${date(a.firstEventAt)}.` : "Aucun événement enregistré pour l'instant."}
      </p>

      {empty ? (
        <div className="mt-6 rounded-(--radius-frame) bg-sand p-6">
          <p className="font-semibold">Aucune activité sur cette période</p>
          <p className="mt-1 text-muted">
            Les compteurs se remplissent quand quelqu&apos;un scanne une étiquette, ouvre une fiche, compare des produits, ajoute au panier ou passe une
            commande de démonstration.
          </p>
        </div>
      ) : (
        <>
          <section aria-labelledby="totals" className="mt-6">
            <h2 id="totals" className="sr-only">
              Totaux
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <li className="rounded-(--radius-frame) border border-line bg-white p-5">
                <p className="font-medium">Sessions</p>
                <p className="type-h2 mt-1 tabular-nums">{n(a.sessions)}</p>
                <p className="mt-1 text-sm text-muted">Appareils actifs (30 minutes sans activité terminent une session). {plural(a.events, "événement", "événements")} au total.</p>
              </li>
              {a.metrics.map((m) => (
                <li key={m.type} className="rounded-(--radius-frame) border border-line bg-white p-5">
                  <p className="font-medium">{m.label}</p>
                  <p className="type-h2 mt-1 tabular-nums">{n(m.total.events)}</p>
                  <p className="text-sm tabular-nums">{plural(m.total.sessions, "session", "sessions")}</p>
                  <Split online={m.online} store={m.store} />
                  {m.type === "CHECKOUT_DEMO" && (
                    <p className="mt-1 text-sm tabular-nums">
                      {plural(a.orders.count, "commande encore en base", "commandes encore en base")} · {formatPrice(a.orders.totalMinor)} fictifs ·{" "}
                      <Link href="/admin/commandes" className="underline underline-offset-4">
                        voir les commandes
                      </Link>
                    </p>
                  )}
                  <p className="mt-2 text-sm text-muted">{m.help}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="top-products" className="mt-10">
            <h2 id="top-products" className="type-h3">
              Produits les plus consultés
            </h2>
            {a.products.length === 0 ? (
              <p className="mt-2 text-muted">Aucune activité produit sur cette période.</p>
            ) : (
              <div tabIndex={0} role="region" aria-labelledby="top-products" className="relative mt-3 overflow-x-auto rounded-(--radius-frame) border border-line bg-white focus-visible:outline-2 focus-visible:outline-navy">
                <table className="w-full min-w-[36rem] text-start text-[0.9375rem]">
                  <thead className="border-b border-line bg-sand/60 text-sm">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Produit</th>
                      {["Vues", "Scans", "Comparé", "Panier"].map((h) => (
                        <th key={h} scope="col" className="px-4 py-2.5 text-end font-semibold">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {a.products.map((p) => (
                      <tr key={p.productId}>
                        <th scope="row" className="px-4 py-2.5 font-normal">
                          <Link href={`/admin/products/${p.productId}`} className="font-medium underline-offset-4 hover:underline">{p.title}</Link>
                          <span className="block text-sm text-muted">{p.sku}</span>
                        </th>
                        {[p.views, p.scans, p.compares, p.carts].map((v, i) => (
                          <td key={i} className={cx("px-4 py-2.5 text-end tabular-nums", v === 0 && "text-muted")}>{n(v)}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section aria-labelledby="top-labels" className="mt-10">
            <h2 id="top-labels" className="type-h3">
              Étiquettes les plus scannées
            </h2>
            {a.labels.length === 0 ? (
              <p className="mt-2 text-muted">Aucun scan sur cette période.</p>
            ) : (
              <div tabIndex={0} role="region" aria-labelledby="top-labels" className="relative mt-3 overflow-x-auto rounded-(--radius-frame) border border-line bg-white focus-visible:outline-2 focus-visible:outline-navy">
                <table className="w-full min-w-[32rem] text-start text-[0.9375rem]">
                  <thead className="border-b border-line bg-sand/60 text-sm">
                    <tr>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Étiquette</th>
                      <th scope="col" className="px-4 py-2.5 font-semibold">Produit</th>
                      <th scope="col" className="px-4 py-2.5 text-end font-semibold">Scans</th>
                      <th scope="col" className="px-4 py-2.5 text-end font-semibold">Sessions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {a.labels.map((l) => (
                      <tr key={l.code}>
                        <th scope="row" className="px-4 py-2.5 font-mono font-semibold tracking-wider">
                          {l.code}
                          {!l.active && <span className="block font-sans text-sm font-normal tracking-normal text-muted">Désactivée</span>}
                        </th>
                        <td className="px-4 py-2.5">{l.title}</td>
                        <td className="px-4 py-2.5 text-end tabular-nums">{n(l.scans)}</td>
                        <td className="px-4 py-2.5 text-end tabular-nums">{n(l.sessions)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      <section aria-labelledby="reset" className="mt-12 max-w-3xl border-t border-line pt-6">
        <h2 id="reset" className="type-h3">
          Remise à zéro
        </h2>
        <p className="mt-1 text-[0.9375rem] text-muted">Avant une présentation, repartez de compteurs vides. Les commandes, produits et étiquettes ne sont pas touchés.</p>
        <ResetForm />
      </section>
    </>
  );
}

function Split({ online, store }: { online: Counts; store: Counts }) {
  return (
    <p className="mt-1 text-sm text-muted tabular-nums">
      En ligne {n(online.events)} · En magasin {n(store.events)}
    </p>
  );
}
