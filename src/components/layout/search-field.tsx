import { Search } from "lucide-react";
import { cx } from "@/components/ui/cx";

/** Works without JavaScript (GET /search). Autocomplete is layered on in Phase 2. */
export function SearchField({ className, defaultValue, id = "site-search" }: { className?: string; defaultValue?: string; id?: string }) {
  return (
    <form action="/search" role="search" className={cx("relative", className)}>
      <label htmlFor={id} className="sr-only">
        Rechercher un produit
      </label>
      <input
        id={id}
        name="q"
        type="search"
        defaultValue={defaultValue}
        autoComplete="off"
        enterKeyHint="search"
        maxLength={100}
        placeholder="Rechercher : frigo, miroir, jacuzzi…"
        className="h-12 w-full rounded-(--radius-control) border border-line bg-white pr-14 pl-4 text-base text-ink placeholder:text-muted/90 transition-colors focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
      />
      <button
        type="submit"
        className="absolute top-1 right-1 flex size-10 cursor-pointer items-center justify-center rounded-(--radius-control) bg-navy text-white transition-colors hover:bg-navy-deep"
      >
        <Search aria-hidden size={20} strokeWidth={2.25} />
        <span className="sr-only">Lancer la recherche</span>
      </button>
    </form>
  );
}
