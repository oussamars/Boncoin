import Link from "next/link";
import { cx } from "./cx";

/** Placeholder wordmark until Boncoin supplies approved logo files (DESIGN_SYSTEM.md §1). */
export function Wordmark({ className, inverted = false }: { className?: string; inverted?: boolean }) {
  return (
    <Link href="/" translate="no" aria-label="Boncoin du Bricolage, accueil" className={cx("group inline-flex flex-col leading-none", className)}>
      <span
        className={cx("flex items-center gap-1.5 text-[1.625rem] font-extrabold tracking-[-0.03em]", inverted ? "text-white" : "text-navy")}
        style={{ fontVariationSettings: '"opsz" 96, "wdth" 78' }}
      >
        Boncoin
        <span aria-hidden className="losange text-[0.55rem] translate-y-[-0.35em]" />
      </span>
      <span className={cx("mt-0.5 text-[0.78rem] font-medium tracking-[0.01em]", inverted ? "text-white/80" : "text-muted")}>
        du bricolage · maison
      </span>
    </Link>
  );
}
