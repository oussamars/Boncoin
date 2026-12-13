import { LabelAddressWarning } from "../address-warning";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import QRCode from "qrcode";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/admin/session";
import { listLabels } from "@/lib/qr/admin";
import { formatPrice } from "@/lib/money";
import { labelUrl, shortLabelUrl } from "@/lib/qr/url";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Imprimer les étiquettes" };

export default function PrintPage({ searchParams }: PageProps<"/admin/qr/imprimer">) {
  return (
    <Suspense fallback={<p className="text-muted">Préparation des étiquettes…</p>}>
      <Sheet searchParams={searchParams} />
    </Suspense>
  );
}

/** Printable shelf labels: QR code, product, demo price, short address and code to type by hand. */
async function Sheet({ searchParams }: { searchParams: PageProps<"/admin/qr/imprimer">["searchParams"] }) {
  await requireAdmin("/admin/qr/imprimer");
  const q = (await searchParams).q;
  const labels = (await listLabels(typeof q === "string" ? q.slice(0, 100) : undefined)).filter((l) => l.active && l.product.status === "ACTIVE");
  const svgs = await Promise.all(labels.map((l) => QRCode.toString(labelUrl(l.code), { type: "svg", errorCorrectionLevel: "M", margin: 0 })));
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/admin/qr" className="inline-flex min-h-11 items-center gap-1.5 text-[0.9375rem] underline underline-offset-4">
          <ArrowLeft aria-hidden size={16} className="rtl:-scale-x-100" />
          Étiquettes QR
        </Link>
        {labels.length > 0 && <PrintButton />}
      </div>
      <h1 className="type-h2 mt-2 print:hidden">
        {labels.length} étiquette{labels.length > 1 ? "s" : ""} à imprimer
      </h1>
      <p className="mt-1 text-[0.9375rem] text-muted print:hidden">Format conseillé : A4, échelle 100 %. Testez un scan sur papier avant d&apos;imprimer en série.</p>
      <LabelAddressWarning />
      {labels.length === 0 ? (
        <p className="mt-4 rounded-(--radius-frame) bg-sand p-5 text-muted">Aucune étiquette active pour un produit en vente.</p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 print:mt-0 print:grid-cols-3 print:gap-2">
          {labels.map((l, i) => (
            <li key={l.code} className="flex break-inside-avoid gap-3 rounded-(--radius-frame) border border-ink bg-white p-3">
              {/* Generated locally from our own label URL: safe markup. */}
              <div aria-hidden className="w-28 shrink-0 [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svgs[i] }} />
              <div className="min-w-0 text-[0.8125rem] leading-snug">
                <p className="line-clamp-3 font-semibold">{l.product.title}</p>
                <p className="mt-1 text-base font-bold tabular-nums">{formatPrice(l.product.priceMinor)}</p>
                <p className="text-muted">Prix de démonstration</p>
                <p className="mt-1 font-mono font-semibold tracking-wider">{l.code}</p>
                <p className="break-all text-muted">{shortLabelUrl(l.code)}</p>
                <p className="text-muted tabular-nums">Réf. {l.product.sku}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
