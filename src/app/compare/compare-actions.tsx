"use client";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { compareListMatches, compareStore, followComparePage, MAX_COMPARE, setCompare, useCompare } from "@/lib/client/local-store";

const noop = () => () => {};
const href = (ids: string[]) => (ids.length ? `/compare?ids=${ids.join(",")}` : "/compare");

/**
 * The page shows what the URL says (shareable). The device's compare list follows it when it was empty or was
 * this page's list; a shared link that differs from the visitor's own list offers to replace it instead.
 */
export function SyncCompare({ ids }: { ids: string[] }) {
  const key = ids.join(",");
  const prev = useRef<string | null>(null);
  const own = useCompare();
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    const next = key ? key.split(",") : [];
    if (prev.current === null) followComparePage([], next);
    else followComparePage(prev.current ? prev.current.split(",") : [], next);
    prev.current = key;
  }, [key]);
  if (!hydrated || !own.length || compareListMatches(ids)) return null;
  return (
    <div role="status" className="mt-4 flex flex-wrap items-center gap-3 rounded-(--radius-control) bg-sand px-4 py-3 text-[0.9375rem]">
      <p className="flex-1">
        Cette comparaison ne correspond pas à la vôtre ({own.length} produit{own.length > 1 ? "s" : ""} gardé{own.length > 1 ? "s" : ""} sur cet appareil).
      </p>
      <button type="button" onClick={() => setCompare(ids)} className={buttonClass("secondary", "md")}>
        Remplacer ma comparaison
      </button>
      <Link href={href(own)} className="inline-flex min-h-11 items-center font-medium underline underline-offset-4">
        Voir la mienne
      </Link>
    </div>
  );
}

export function RemoveFromComparison({ id, ids, title }: { id: string; ids: string[]; title: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        const rest = ids.filter((x) => x !== id);
        followComparePage(ids, rest);
        router.replace(href(rest), { scroll: false });
      }}
      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-paper/90 hover:bg-white"
    >
      <X aria-hidden size={18} />
      <span className="sr-only">Retirer {title} de la comparaison</span>
    </button>
  );
}

export function AddToComparison({ id, ids, title }: { id: string; ids: string[]; title: string }) {
  const router = useRouter();
  const full = ids.length >= MAX_COMPARE;
  return (
    <div>
      <button
        type="button"
        disabled={full}
        aria-describedby={full ? `full-${id}` : undefined}
        onClick={() => {
          const next = [...ids, id];
          followComparePage(ids, next);
          router.replace(href(next), { scroll: false });
        }}
        className={buttonClass("secondary", "md")}
      >
        <Plus aria-hidden size={18} />
        Ajouter à la comparaison<span className="sr-only"> : {title}</span>
      </button>
      {full && (
        <p id={`full-${id}`} className="mt-1 text-sm text-muted">
          {MAX_COMPARE} produits maximum : retirez-en un d&apos;abord.
        </p>
      )}
    </div>
  );
}

/**
 * /compare without ids: open the list saved on this device, or explain how to start. `gone`: ids from the URL
 * that are no longer in the catalogue; they leave the device list first (otherwise the redirect would loop).
 */
export function CompareFromDevice({ gone = [] }: { gone?: string[] }) {
  const stored = useCompare();
  const ids = stored.filter((id) => !gone.includes(id));
  const router = useRouter();
  const goneKey = gone.join(",");
  useEffect(() => {
    if (!goneKey) return;
    const out = goneKey.split(",");
    const current = compareStore.read();
    if (current.some((id) => out.includes(id))) setCompare(current.filter((id) => !out.includes(id)));
  }, [goneKey]);
  // False during server render and hydration: the device list is unknown until then (no empty-state flash).
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  const target = ids.length ? href(ids) : null;
  useEffect(() => {
    if (target) router.replace(target);
  }, [target, router]);
  if (!hydrated || ids.length) return <p className="mt-6 text-muted">Chargement de votre comparaison…</p>;
  return (
    <div className="mt-6 rounded-(--radius-frame) bg-sand p-6">
      <p className="type-h3">Aucun produit à comparer</p>
      <p className="mt-2 max-w-prose text-muted">
        Touchez « Comparer » sur 2 à {MAX_COMPARE} produits du même type, par exemple deux réfrigérateurs : leurs caractéristiques s&apos;affichent ici côte à côte.
      </p>
      <Link href="/categories/refrigerateurs" className={buttonClass("primary", "md", "mt-4")}>
        Voir les réfrigérateurs
      </Link>
    </div>
  );
}
