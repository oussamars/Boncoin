import { cx } from "./cx";

type Variant = "primary" | "secondary" | "quiet" | "yellow";
type Size = "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-(--radius-control) font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer select-none";
const variants: Record<Variant, string> = {
  primary: "bg-navy text-white hover:bg-navy-deep active:bg-navy-deep",
  secondary: "border border-ink text-ink hover:bg-ink hover:text-paper",
  quiet: "text-ink underline-offset-4 hover:underline",
  yellow: "bg-yellow text-ink hover:brightness-95",
};
const sizes: Record<Size, string> = {
  md: "min-h-11 px-4 text-[0.9375rem]",
  lg: "min-h-12 px-6 text-base",
};

/** Shared button styles for <button> and <Link>. */
export function buttonClass(variant: Variant = "primary", size: Size = "md", extra?: string) {
  return cx(base, variants[variant], variant === "quiet" ? "px-1" : sizes[size], extra);
}
