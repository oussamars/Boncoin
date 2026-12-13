import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Download, Printer, Search } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { requireAdmin } from "@/lib/admin/session";
import { listLabels } from "@/lib/qr/admin";
import { shortLabelUrl } from "@/lib/qr/url";
import { toggleLabelAction } from "./actions";
import { LabelAddressWarning } from "./address-warning";
import { CreateLabelForm, RemapForm } from "./label-forms";

export const metadata: Metadata = { title: "Étiquettes QR" };

export default function AdminQrPage({ searchParams }: PageProps<"/admin/qr">) {
  return (
    <Suspense fallback={<p className="text-muted">Chargement des étiquettes…</p>}>
      <Labels searchParams={searchParams} />
    </Suspense>
  );
}

async function Labels({ searchParams }: { searchParams: PageProps<"/admin/qr">["searchParams"] }) {
  await requireAdmin("/admin/qr");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const labels = await listLabels(q);
  const printable = labels.filter((l) => l.active && l.product.status === "ACTIVE");
  return (
    <>
      <h1 className="type-h2">Étiquettes QR</h1>
      <p className="mt-1 max-w-3xl text-[0.9375rem] text-muted">
        Chaque étiquette ouvre la fiche du produit en mode magasin. Une étiquette garde son code imprimé : on peut la réaffecter à un autre produit ou la
        désactiver sans la réimprimer. Les scans sont des passages enregistrés, pas des personnes distinctes.
      </p>
      <LabelAddressWarning />

      <div className="mt-6 grid gap-6 rounded-(--radius-frame) border border-line bg-white p-5 lg:grid-cols-2">
        <CreateLabelForm />
        <form action="/admin/qr">
          <label htmlFor="q" className="block font-medium">
            Rechercher une étiquette
          </label>
          <div className="mt-1 flex flex-wrap gap-3">
            <input
              id="q"
              name="q"
              defaultValue={q}
              maxLength={100}
              placeholder="Code, référence ou titre"
              className="h-11 min-w-0 flex-1 basis-48 rounded-(--radius-control) border border-line bg-white px-3 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
            />
            <button type="submit" className={buttonClass("secondary", "md")}>
              <Search aria-hidden size={18} />
              Rechercher
            </button>
          </div>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="font-medium">
          {labels.length} étiquette{labels.length > 1 ? "s" : ""}
        </p>
        {printable.length > 0 ? (
          <Link href={`/admin/qr/imprimer${q ? `?q=${encodeURIComponent(q)}` : ""}`} className={buttonClass("secondary", "md")}>
            <Printer aria-hidden size={18} />
            Imprimer {printable.length} étiquette{printable.length > 1 ? "s" : ""} active{printable.length > 1 ? "s" : ""}
          </Link>
        ) : (
          <p className="text-sm text-muted">Aucune étiquette active à imprimer dans cette liste.</p>
        )}
      </div>

      {labels.length === 0 ? (
        <p className="mt-3 rounded-(--radius-frame) bg-sand p-5 text-muted">Aucune étiquette ne correspond à cette recherche.</p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-(--radius-frame) border border-line bg-white">
          {labels.map((l) => (
            <li key={l.code} className="grid gap-x-6 gap-y-2 px-4 py-3 md:grid-cols-[8rem_minmax(0,1fr)_auto]">
              <div>
                <p className="font-mono text-lg font-semibold tracking-wider">{l.code}</p>
                <p className={cx("text-sm font-medium", l.active ? "text-success" : "text-muted")}>{l.active ? "Active" : "Désactivée"}</p>
              </div>
              <div className="min-w-0">
                <Link href={`/admin/products/${l.product.id}`} className="font-semibold underline-offset-4 hover:underline">
                  {l.product.title}
                </Link>
                <p className="text-sm text-muted tabular-nums">
                  {l.product.sku}
                  {l.product.status !== "ACTIVE" && " · produit pas en vente"} · {l.scans} scan{l.scans > 1 ? "s" : ""} · {shortLabelUrl(l.code)}
                </p>
                <details className="mt-1">
                  <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium underline underline-offset-4">Réaffecter à un autre produit</summary>
                  <RemapForm code={l.code} />
                </details>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {(["svg", "png"] as const).map((f) => (
                  <a key={f} href={`/admin/qr/${l.code}/${f}`} download className={buttonClass("secondary", "md", "px-3")}>
                    <Download aria-hidden size={16} />
                    {f.toUpperCase()}
                    <span className="sr-only"> de l&apos;étiquette {l.code}</span>
                  </a>
                ))}
                <form action={toggleLabelAction}>
                  <input type="hidden" name="code" value={l.code} />
                  <input type="hidden" name="active" value={l.active ? "0" : "1"} />
                  <button type="submit" className={buttonClass(l.active ? "secondary" : "primary", "md")}>
                    {l.active ? "Désactiver" : "Réactiver"}
                    <span className="sr-only"> l&apos;étiquette {l.code}</span>
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
