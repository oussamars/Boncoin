"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cx } from "@/components/ui/cx";

const items = [
  { href: "/admin/products", label: "Produits" },
  { href: "/admin/qr", label: "Étiquettes QR" },
  { href: "/admin/analytics", label: "Statistiques" },
];

/** Links, with the current section marked once the URL is known (the fallback has no marking). */
export function AdminNav() {
  return (
    <Suspense fallback={<NavList pathname={null} />}>
      <CurrentNav />
    </Suspense>
  );
}

function CurrentNav() {
  return <NavList pathname={usePathname()} />;
}

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav aria-label="Administration">
      <ul className="flex gap-1">
        {items.map((i) => {
          const current = !!pathname?.startsWith(i.href);
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={current ? "page" : undefined}
                className={cx("inline-flex min-h-11 items-center rounded-(--radius-control) px-3 font-medium hover:bg-sand", current && "bg-sand font-semibold")}
              >
                {i.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
