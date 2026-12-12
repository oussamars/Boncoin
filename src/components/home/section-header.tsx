import Link from "next/link";

export function SectionHeader({ id, title, description, href, linkLabel }: { id: string; title: string; description?: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 lg:mb-8">
      <div className="max-w-2xl">
        <h2 id={id} className="type-h2">
          {title}
        </h2>
        {description && <p className="mt-2 text-muted">{description}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-1 underline-offset-4 hover:decoration-2">
          {linkLabel ?? "Tout voir"}
        </Link>
      )}
    </div>
  );
}
