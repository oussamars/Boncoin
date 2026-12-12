"use client";
import { usePathname, useSearchParams } from "next/navigation";
import { leaveStoreMode } from "@/lib/store-mode-actions";
import { cx } from "@/components/ui/cx";

/** Works before hydration too: the form then returns to the home page. */
export function LeaveStoreMode({ className, children = "Passer en mode en ligne" }: { className?: string; children?: React.ReactNode }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  return (
    <form action={leaveStoreMode}>
      <input type="hidden" name="path" value={pathname + (search ? `?${search}` : "")} />
      <button
        type="submit"
        className={cx("inline-flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4 hover:text-navy", className)}
      >
        {children}
      </button>
    </form>
  );
}
