import { cx } from "./cx";

export function Container({ children, className, as: As = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "section" | "nav" | "header" | "footer" | "main" }) {
  return <As className={cx("mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-10", className)}>{children}</As>;
}
