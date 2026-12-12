"use client";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Clock, LayoutGrid, Search } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cx } from "@/components/ui/cx";
import { fetchJson, isAbort } from "@/lib/client/fetch-json";
import { clearRecentSearches, rememberSearch, useRecentSearches } from "@/lib/client/local-store";
import { formatPrice } from "@/lib/money";
import { SUGGEST_MIN_CHARS, type Suggestions } from "@/lib/search/suggest-types";

const DEBOUNCE_MS = 150;

type Option =
  | { kind: "recent"; label: string; href: string; query: string }
  | { kind: "category"; label: string; href: string; count: number }
  | { kind: "product"; label: string; href: string; price: string; category: string; image: { url: string; alt: string } | null }
  | { kind: "all"; label: string; href: string };

type Load = { status: "idle" } | { status: "loading"; query: string } | { status: "ready"; query: string; data: Suggestions } | { status: "error"; query: string };

/**
 * Recently fetched suggestions, so deleting a letter does not refetch. Bounded, and expired after a minute
 * like the API's max-age: prices shown here must not outlive a price change by more than that.
 */
const CACHE_TTL_MS = 60_000;
const cache = new Map<string, { at: number; data: Suggestions }>();
const remember = (q: string, data: Suggestions) => {
  cache.set(q, { at: Date.now(), data });
  if (cache.size > 50) cache.delete(cache.keys().next().value!);
};
function cached(q: string): Suggestions | undefined {
  const hit = cache.get(q);
  if (!hit) return undefined;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    cache.delete(q);
    return undefined;
  }
  return hit.data;
}

const searchHref = (q: string) => `/search?q=${encodeURIComponent(q)}`;

/**
 * Site search with autocomplete (ARIA 1.2 combobox + listbox). Still a plain GET form to /search, so it works
 * before hydration and without JavaScript. Recent searches stay on this device (localStorage).
 */
export function SearchField({ className, defaultValue = "", id = "site-search" }: { className?: string; defaultValue?: string; id?: string }) {
  const router = useRouter();
  const recent = useRecentSearches();
  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [load, setLoad] = useState<Load>({ status: "idle" });
  const inputRef = useRef<HTMLInputElement>(null);
  const listboxId = `${id}-listbox`;
  const statusId = useId();

  const query = value.trim();
  const typing = query.length >= SUGGEST_MIN_CHARS;

  useEffect(() => {
    // Only while the customer is using the field: a prefilled field (search page) must not fetch on load.
    if (!typing || !open) return;
    if (cached(query.toLowerCase())) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoad({ status: "loading", query });
      fetchJson<Suggestions>(`/api/search/suggest?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((data) => {
          remember(query.toLowerCase(), data);
          setLoad({ status: "ready", query, data });
        })
        .catch((err) => {
          if (!isAbort(err)) setLoad({ status: "error", query });
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, typing, open]);

  // Suggestions shown only for the text currently typed (never stale ones for an older query).
  const data = (typing ? cached(query.toLowerCase()) : undefined) ?? (load.status === "ready" && load.query === query ? load.data : null);
  const options: Option[] = !typing
    ? recent.map((r) => ({ kind: "recent", label: r, query: r, href: searchHref(r) }))
    : data
      ? [
          ...data.categories.map((c): Option => ({ kind: "category", label: c.name, href: `/categories/${c.slug}`, count: c.count })),
          ...data.products.map(
            (p): Option => ({
              kind: "product",
              label: p.title,
              href: `/products/${p.slug}`,
              price: `${p.fromPrice ? "dès " : ""}${formatPrice(p.priceMinor)}`,
              category: p.categoryName,
              image: p.image,
            }),
          ),
          ...(data.total > 0 ? [{ kind: "all", label: `Voir les ${data.total} résultat${data.total > 1 ? "s" : ""} pour « ${query} »`, href: searchHref(query) } as Option] : []),
        ]
      : [];
  const failed = typing && load.status === "error" && load.query === query;
  // An error for an older query must not hide the list while the new one is on its way.
  const pendingForQuery = typing && !data && !failed;
  const empty = typing && data !== null && options.length === 0;
  const expanded = open && (options.length > 0 || pendingForQuery || failed || empty);
  const activeIndex = active < options.length ? active : -1;

  function go(option: Option) {
    rememberSearch(option.kind === "recent" ? option.query : query);
    if (option.kind === "recent") setValue(option.query);
    setOpen(false);
    setActive(-1);
    router.push(option.href);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    // Keys pressed while an input method composes text (Arabic, accents) belong to the composition.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      if (!options.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      // Wraps through "no selection" (-1) so the typed text can be submitted as is.
      setActive((i) => {
        const next = i + step;
        return next >= options.length ? -1 : next < -1 ? options.length - 1 : next;
      });
    } else if (e.key === "Enter" && expanded && activeIndex >= 0) {
      e.preventDefault();
      go(options[activeIndex]);
    } else if (e.key === "Escape") {
      if (expanded) {
        e.preventDefault();
        setOpen(false);
        setActive(-1);
      } else if (value) {
        e.preventDefault();
        setValue("");
      }
    }
  }

  let groupStart = 0;
  const groups: { title: string; items: Option[]; start: number }[] = [];
  for (const [title, kinds] of [
    ["Recherches récentes", ["recent"]],
    ["Rayons", ["category"]],
    ["Produits", ["product"]],
    ["", ["all"]],
  ] as const) {
    const items = options.filter((o) => (kinds as readonly string[]).includes(o.kind));
    if (items.length) {
      groups.push({ title, items, start: groupStart });
      groupStart += items.length;
    }
  }

  return (
    <form
      action="/search"
      role="search"
      className={cx("relative", className)}
      // Closes only when focus leaves the whole search (keyboard users can Tab to "Effacer l'historique").
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onSubmit={(e) => {
        e.preventDefault();
        if (!query) return inputRef.current?.focus();
        rememberSearch(query);
        setOpen(false);
        setActive(-1);
        router.push(searchHref(query));
      }}
    >
      <label htmlFor={id} className="sr-only">
        Rechercher un produit
      </label>
      <input
        ref={inputRef}
        id={id}
        name="q"
        type="search"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && activeIndex >= 0 ? `${id}-opt-${activeIndex}` : undefined}
        aria-describedby={statusId}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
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
      <p id={statusId} role="status" className="sr-only">
        {expanded && options.length > 0
          ? typing
            ? `${options.length} suggestion${options.length > 1 ? "s" : ""}. Flèches haut et bas pour choisir.`
            : `${options.length} recherche${options.length > 1 ? "s" : ""} récente${options.length > 1 ? "s" : ""}.`
          : ""}
      </p>
      {/* Mouse down keeps focus in the field (onBlur would close the list before the click lands). */}
      <div
        hidden={!expanded}
        onMouseDown={(e) => e.preventDefault()}
        className="absolute inset-x-0 top-[calc(100%+0.375rem)] z-50 max-h-[min(70dvh,32rem)] overflow-y-auto overscroll-contain rounded-(--radius-frame) border border-line bg-white py-2 text-ink shadow-pop"
      >
        <div id={listboxId} role="listbox" aria-label="Suggestions de recherche">
          {expanded && groups.map((g) => (
            <div key={g.title || "all"} role="group" aria-label={g.title || undefined} className={g.title ? "" : "mt-1 border-t border-line pt-1"}>
              {g.title && (
                <div role="presentation" className="px-4 pt-2 pb-1 text-sm font-semibold text-muted">
                  {g.title}
                </div>
              )}
              {g.items.map((o, i) => {
                const index = g.start + i;
                return (
                  <div
                    key={`${o.kind}:${o.href}`}
                    id={`${id}-opt-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    onClick={() => go(o)}
                    onMouseMove={() => index !== activeIndex && setActive(index)}
                    className={cx("flex min-h-11 cursor-pointer items-center gap-3 px-4 py-1.5", index === activeIndex && "bg-sand")}
                  >
                    <OptionContent option={o} />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        {!typing && options.length > 0 && (
          <button
            type="button"
            onClick={() => {
              clearRecentSearches();
              inputRef.current?.focus();
            }}
            className="mx-4 mt-1 inline-flex min-h-11 cursor-pointer items-center text-[0.9375rem] font-medium text-navy underline underline-offset-4 hover:text-ink"
          >
            Effacer l&apos;historique
          </button>
        )}
        {pendingForQuery && options.length === 0 && <p className="px-4 py-3 text-muted">Recherche en cours…</p>}
        {failed && <p className="px-4 py-3 text-muted">Suggestions indisponibles. Appuyez sur Entrée pour lancer la recherche.</p>}
        {empty && <p className="px-4 py-3 text-muted">Aucune suggestion. Appuyez sur Entrée pour lancer la recherche.</p>}
      </div>
    </form>
  );
}

function OptionContent({ option: o }: { option: Option }) {
  switch (o.kind) {
    case "recent":
      return (
        <>
          <Clock aria-hidden size={18} className="shrink-0 text-muted" />
          <span className="truncate">{o.label}</span>
        </>
      );
    case "category":
      return (
        <>
          <LayoutGrid aria-hidden size={18} className="shrink-0 text-muted" />
          <span className="flex-1 truncate font-medium">{o.label}</span>
          <span className="text-sm text-muted tabular-nums">
            {o.count} produit{o.count > 1 ? "s" : ""}
          </span>
        </>
      );
    case "product":
      return (
        <>
          <span className="relative size-10 shrink-0 overflow-hidden rounded-(--radius-control) bg-sand">
            {o.image && <Image src={o.image.url} alt="" fill sizes="40px" className="object-cover" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 leading-snug">{o.label}</span>
            <span className="block truncate text-sm text-muted">{o.category}</span>
          </span>
          <span className="shrink-0 text-[0.9375rem] font-semibold tabular-nums">{o.price}</span>
        </>
      );
    case "all":
      return (
        <>
          <Search aria-hidden size={18} className="shrink-0 text-navy" />
          <span className="truncate font-medium text-navy">{o.label}</span>
        </>
      );
  }
}
