import Link from "next/link";
import { ChevronRight } from "lucide-react";

export interface Crumb {
  href: string;
  label: string;
}

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="text-sm text-muted">
      <ol className="flex flex-wrap items-center gap-1">
        <li>
          <Link href="/" className="inline-flex min-h-8 items-center hover:text-ink hover:underline underline-offset-4">Accueil</Link>
        </li>
        {items.map((c, i) => (
          <li key={c.href} className="flex items-center gap-1">
            <ChevronRight aria-hidden size={14} className="rtl:-scale-x-100" />
            {i === items.length - 1 ? (
              <span aria-current="page" className="text-ink">{c.label}</span>
            ) : (
              <Link href={c.href} className="inline-flex min-h-8 items-center hover:text-ink hover:underline underline-offset-4">{c.label}</Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
