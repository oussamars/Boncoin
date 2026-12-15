import Link from "next/link";
import type { CollectionData } from "@/lib/catalog/types";
import { Frame } from "@/components/ui/frame";
import { cx } from "@/components/ui/cx";

/** `rail` (home page teasers): the same horizontal scroll as the product rails on phones, a grid from md. */
const RAIL = "-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:scroll-px-6 sm:px-6 md:mx-0 md:grid md:gap-x-5 md:gap-y-8 md:overflow-visible md:px-0";
/** Otherwise (an index like /pieces): every collection stays visible in a grid. */
const GRID = "grid gap-x-4 gap-y-8 sm:gap-x-5";

export function CollectionTiles({ collections, variant = "room", rail = false }: { collections: CollectionData[]; variant?: "room" | "project"; rail?: boolean }) {
  const room = variant === "room";
  return (
    <ul className={cx(rail ? RAIL : GRID, room ? cx(!rail && "grid-cols-2", "md:grid-cols-3 lg:grid-cols-5") : cx(!rail && "sm:grid-cols-2", "md:grid-cols-2 lg:grid-cols-4"))}>
      {collections.map((c) => (
        <li key={c.slug} className={cx(rail && "shrink-0 snap-start md:w-auto", rail && (room ? "w-[44%] xs:w-[40%] sm:w-[31%]" : "w-[80%] sm:w-[56%]"))}>
          <Link href={`/collections/${c.slug}`} className="group block">
            <Frame
              image={c.image}
              label={c.title}
              ratio={room ? "4/5" : "4/3"}
              sizes={
                room
                  ? "(min-width: 1024px) 19vw, (min-width: 768px) 31vw, (min-width: 640px) calc((100vw - 48px) * 0.31), (min-width: 400px) calc((100vw - 32px) * 0.4), calc((100vw - 32px) * 0.44)"
                  : "(min-width: 1024px) 24vw, (min-width: 768px) 46vw, (min-width: 640px) calc((100vw - 48px) * 0.56), calc((100vw - 32px) * 0.8)"
              }
              imgClassName="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
            />
            <span className="mt-3 block type-h3 group-hover:underline underline-offset-4">{c.title}</span>
            {!room && <span className="mt-1 line-clamp-2 block text-[0.9375rem] text-muted">{c.description}</span>}
            <span className="mt-1 block text-[0.8125rem] text-muted">{c.productCount} produits</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
