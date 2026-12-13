import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink } from "lucide-react";
import { Frame } from "@/components/ui/frame";
import { getAdminProduct } from "@/lib/catalog/admin";
import { requireAdmin } from "@/lib/admin/session";
import { idSchema } from "@/lib/ids";
import { moveImage } from "../actions";
import { ProductForm } from "./product-form";

export const metadata: Metadata = { title: "Modifier un produit" };

export default function AdminProductPage({ params }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<p className="text-muted">Chargement du produit…</p>}>
      <AdminProduct params={params} />
    </Suspense>
  );
}

async function AdminProduct({ params }: { params: PageProps<"/admin/products/[id]">["params"] }) {
  const { id } = await params;
  await requireAdmin(`/admin/products/${id}`);
  const product = idSchema.safeParse(id).success ? await getAdminProduct(id) : null;
  if (!product) notFound();
  return (
    <>
      <Link href="/admin/products" className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] underline underline-offset-4">
        <ArrowLeft aria-hidden size={16} className="rtl:-scale-x-100" />
        Tous les produits
      </Link>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h1 className="type-h2">{product.title}</h1>
        <Link href={`/products/${product.slug}`} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-navy underline underline-offset-4">
          Voir la fiche
          <ExternalLink aria-hidden size={16} />
          <span className="sr-only">(nouvel onglet)</span>
        </Link>
      </div>
      <p className="text-[0.9375rem] text-muted tabular-nums">
        Réf. {product.sku}
        {product.isDemo && " · produit de démonstration"}
      </p>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <ProductForm product={product} />
        <section aria-labelledby="photos">
          <h2 id="photos" className="type-h3">
            Photos
          </h2>
          <p className="mt-1 text-sm text-muted">La première est la photo principale (fiche, listes, étiquettes).</p>
          {product.images.length === 0 ? (
            <p className="mt-3 rounded-(--radius-frame) bg-sand p-4 text-sm text-muted">Aucune photo : la boutique affiche un emplacement neutre.</p>
          ) : (
            <ol className="mt-3 space-y-3">
              {product.images.map((img, i) => (
                <li key={img.id} className="flex items-center gap-3 rounded-(--radius-frame) border border-line bg-white p-2">
                  <Frame image={{ url: img.url, alt: img.alt, width: null, height: null, credit: null }} label={product.title} sizes="64px" ratio="1/1" className="w-16 shrink-0" />
                  <span className="flex-1 text-sm">
                    {i === 0 ? <strong className="font-semibold">Principale</strong> : `Photo ${i + 1}`}
                  </span>
                  {(["up", "down"] as const).map((direction) => {
                    const disabled = direction === "up" ? i === 0 : i === product.images.length - 1;
                    return (
                      <form key={direction} action={moveImage}>
                        <input type="hidden" name="productId" value={product.id} />
                        <input type="hidden" name="imageId" value={img.id} />
                        <input type="hidden" name="direction" value={direction} />
                        <button
                          type="submit"
                          disabled={disabled}
                          className="flex size-11 cursor-pointer items-center justify-center rounded-(--radius-control) border border-line hover:bg-sand disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {direction === "up" ? <ArrowUp aria-hidden size={18} /> : <ArrowDown aria-hidden size={18} />}
                          <span className="sr-only">
                            {direction === "up" ? "Monter" : "Descendre"} la photo {i + 1}
                          </span>
                        </button>
                      </form>
                    );
                  })}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}
