"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { ArrowDownUp } from "lucide-react";
import { SORT_OPTIONS, type SortKey } from "@/lib/catalog/types";

export function SortSelect({ value, className }: { value: SortKey; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  return (
    <div className={`flex items-center gap-1.5 sm:gap-2 ${className ?? ""}`}>
      <label htmlFor="sort" className="shrink-0 text-sm text-muted">
        {/* Phones: an icon saves room for the selected value; the text stays for screen readers. */}
        <ArrowDownUp aria-hidden size={18} className="sm:hidden" />
        <span className="max-sm:sr-only">Trier par</span>
      </label>
      <select
        id="sort"
        value={value}
        aria-busy={pending}
        onChange={(e) => {
          const next = new URLSearchParams(params);
          if (e.target.value === "pertinence") next.delete("tri");
          else next.set("tri", e.target.value);
          const qs = next.toString();
          startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
        }}
        className="h-11 min-w-0 flex-1 cursor-pointer rounded-(--radius-control) border border-line bg-white text-ink pr-6 pl-2 text-sm sm:pr-8 sm:pl-3 sm:text-[0.9375rem] font-medium hover:border-ink"
      >
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </div>
  );
}
