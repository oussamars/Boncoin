import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { listAdminProducts } from "@/lib/catalog/admin";
import { requireAdmin } from "@/lib/admin/session";
import { formatPrice } from "@/lib/money";
import { STATUS_LABEL, StatusBadge } from "./status";

export const metadata: Metadata = { title: "Produits" };

const statuses = ["ACTIVE", "DRAFT", "ARCHIVED"] as const;

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<p className="text-muted">Chargement des produits…</p>}>
      <ProductList searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductList({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  await requireAdmin("/admin/products");
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 100) : "";
  const status = statuses.find((s) => s === sp.statut);
  const rows = await listAdminProducts({ q, status });
  return (
    <>
      <h1 className="type-h2">Produits</h1>
      <p className="mt-1 text-[0.9375rem] text-muted">
        Catalogue de démonstration. Une modification s&apos;affiche aussitôt sur la boutique, en ligne comme en magasin.
      </p>
      <form action="/admin/products" className="mt-5 flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1 basis-60">
          <label htmlFor="q" className="block text-sm font-medium">
            Titre ou référence
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            maxLength={100}
            className="mt-1 h-11 w-full rounded-(--radius-control) border border-line bg-white px-3 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
          />
        </div>
        <div>
          <label htmlFor="statut" className="block text-sm font-medium">
            Statut
          </label>
          <select
            id="statut"
            name="statut"
            defaultValue={status ?? ""}
            className="mt-1 h-11 rounded-(--radius-control) border border-line bg-white px-3 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
          >
            <option value="">Tous</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className={buttonClass("primary", "md")}>
          <Search aria-hidden size={18} />
          Filtrer
        </button>
      </form>
      <p role="status" className="mt-5 text-[0.9375rem] font-medium">
        {rows.length} produit{rows.length > 1 ? "s" : ""}
      </p>
      {rows.length === 0 ? (
        <p className="mt-3 rounded-(--radius-frame) bg-sand p-5 text-muted">Aucun produit ne correspond à ces critères.</p>
      ) : (
        <div tabIndex={0} role="region" aria-label="Produits du catalogue" className="relative mt-3 overflow-x-auto rounded-(--radius-frame) border border-line bg-white focus-visible:outline-2 focus-visible:outline-navy">
          <table className="w-full min-w-[44rem] text-left text-[0.9375rem]">
            <caption className="sr-only">Produits du catalogue de démonstration</caption>
            <thead className="bg-sand/60 text-sm text-muted">
              <tr>
                <th scope="col" className="py-2 pr-3 pl-4 font-medium">Produit</th>
                <th scope="col" className="px-3 py-2 font-medium">Rayon</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Prix</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Stock</th>
                <th scope="col" className="px-3 py-2 pr-4 font-medium">Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="py-2 pr-3 pl-4">
                    <Link href={`/admin/products/${p.id}`} className="font-semibold underline-offset-4 hover:underline">
                      {p.title}
                    </Link>
                    <span className="block text-sm text-muted tabular-nums">{p.sku}</span>
                  </td>
                  <td className="px-3 py-2 text-muted">{p.category}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                    {formatPrice(p.priceMinor)}
                    {p.compareAtMinor && <span className="block text-sm text-muted line-through">{formatPrice(p.compareAtMinor)}</span>}
                  </td>
                  <td className={cx("px-3 py-2 text-right tabular-nums", p.stock === 0 && "font-semibold text-danger")}>{p.stock}</td>
                  <td className="px-3 py-2 pr-4">
                    <StatusBadge status={p.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
