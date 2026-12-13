import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/session";
import { listAssistance, shopTime } from "@/lib/assistance";
import { markHandledAction } from "./actions";

export const metadata: Metadata = { title: "Demandes de vendeur" };

export default function AssistancePage() {
  return (
    <Suspense fallback={<p className="text-muted">Chargement des demandes…</p>}>
      <Requests />
    </Suspense>
  );
}

const day = (d: Date) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Casablanca" }).format(d);

async function Requests() {
  await requireAdmin("/admin/demandes");
  const { open, done } = await listAssistance();
  return (
    <>
      <h1 className="type-h2">Demandes de vendeur</h1>
      <p className="mt-1 max-w-3xl text-[0.9375rem] text-muted">
        File de démonstration : les clients en mode magasin peuvent « demander un vendeur » sur une fiche. Personne n&apos;est prévenu automatiquement, et
        aucune donnée personnelle n&apos;est enregistrée. Une demande par appareil et par produit toutes les 10 minutes.
      </p>

      <h2 className="type-h3 mt-8">
        En attente <span className="text-muted tabular-nums">({open.length})</span>
      </h2>
      {open.length === 0 ? (
        <p className="mt-3 rounded-(--radius-frame) bg-sand p-5 text-muted">Aucune demande en attente.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-(--radius-frame) border border-line bg-white">
          {open.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <Link href={`/products/${r.product.slug}`} className="font-semibold underline-offset-4 hover:underline">
                  {r.product.title}
                </Link>
                <p className="text-sm text-muted">
                  {r.product.sku} · {r.store.name} · {day(r.createdAt)} à {shopTime(r.createdAt)}
                  {r.zone && ` · ${r.zone.verified ? "rayon" : "zone indicative"} : ${r.zone.zone}`}
                </p>
              </div>
              <form action={markHandledAction}>
                <input type="hidden" name="id" value={r.id} />
                <button type="submit" className={buttonClass("primary", "md")}>
                  Marquer comme traitée<span className="sr-only"> : {r.product.title}</span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <>
          <h2 className="type-h3 mt-8">Traitées récemment</h2>
          <ul className="mt-3 divide-y divide-line rounded-(--radius-frame) border border-line bg-white">
            {done.map((r) => (
              <li key={r.id} className="p-4 text-[0.9375rem]">
                <span className="font-medium">{r.product.title}</span>
                <span className="text-muted">
                  {" "}
                  · demandée le {day(r.createdAt)} à {shopTime(r.createdAt)}
                  {r.handledAt && `, traitée à ${shopTime(r.handledAt)}`}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
