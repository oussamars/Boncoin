import Link from "next/link";
import type { CollectionData } from "@/lib/catalog/types";
import { Frame } from "@/components/ui/frame";
import { cx } from "@/components/ui/cx";

export function CollectionTiles({ collections, variant = "room" }: { collections: CollectionData[]; variant?: "room" | "project" }) {
  return (
    <ul className={cx("grid gap-x-4 gap-y-8 sm:gap-x-5", variant === "room" ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-5" : "sm:grid-cols-2 lg:grid-cols-4")}>
      {collections.map((c) => (
        <li key={c.slug}>
          <Link href={`/collections/${c.slug}`} className="group block">
            <Frame image={c.image} label={c.title} ratio={variant === "room" ? "4/5" : "4/3"} sizes={variant === "room" ? "(min-width: 1024px) 19vw, (min-width: 768px) 31vw, 46vw" : "(min-width: 1024px) 24vw, (min-width: 640px) 46vw, 92vw"} imgClassName="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
            <span className="mt-3 block type-h3 group-hover:underline underline-offset-4">{c.title}</span>
            {variant === "project" && <span className="mt-1 block text-[0.9375rem] text-muted">{c.description}</span>}
            <span className="mt-1 block text-[0.8125rem] text-muted">{c.productCount} produits</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
