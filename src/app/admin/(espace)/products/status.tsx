import type { ProductStatus } from "@/generated/prisma/client";
import { cx } from "@/components/ui/cx";

export const STATUS_LABEL: Record<ProductStatus, string> = { ACTIVE: "En vente", DRAFT: "Brouillon", ARCHIVED: "Archivé" };
export const STATUS_HELP: Record<ProductStatus, string> = {
  ACTIVE: "Visible sur la boutique et via ses étiquettes QR.",
  DRAFT: "Masqué de la boutique ; ses étiquettes affichent « étiquette plus active ».",
  ARCHIVED: "Retiré de la vente ; ses étiquettes affichent « étiquette plus active ».",
};

export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span
      className={cx(
        "inline-flex rounded-(--radius-tag) px-1.5 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap",
        status === "ACTIVE" ? "border border-ink text-ink" : "border border-line bg-sand text-muted",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
