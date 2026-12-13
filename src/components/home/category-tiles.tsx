import Link from "next/link";
import type { CategoryData } from "@/lib/catalog/types";
import { Frame } from "@/components/ui/frame";

export function CategoryTiles({ categories }: { categories: CategoryData[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 sm:scroll-px-6 md:scroll-px-0 gap-3 overflow-x-auto px-4 pb-2 no-scrollbar sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 lg:gap-6">
      {categories.map((c) => (
        <li key={c.slug} className="w-[38%] shrink-0 snap-start xs:w-[34%] sm:w-[24%] md:w-auto">
          <Link href={`/categories/${c.slug}`} className="group block">
            <Frame image={c.image} label={c.name} ratio="1/1" sizes="(min-width: 768px) 24vw, (min-width: 640px) calc((100vw - 48px) * 0.24), (min-width: 400px) calc((100vw - 32px) * 0.34), calc((100vw - 32px) * 0.38)" imgClassName="transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none" />
            <span className="mt-2.5 block text-[0.9375rem] leading-snug font-semibold group-hover:underline underline-offset-4 sm:text-base">{c.name}</span>
            <span className="block text-[0.8125rem] text-muted">{c.productCount} produits</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
