import { cx } from "./cx";

type Tone = "promo" | "store" | "demo" | "new";
const tones: Record<Tone, string> = {
  promo: "bg-yellow text-ink",
  store: "bg-yellow text-ink",
  demo: "border border-line text-muted bg-paper",
  new: "border border-ink text-ink bg-paper",
};

export function Tag({ tone, children, className }: { tone: Tone; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-(--radius-tag) px-2 py-0.5 text-[0.8125rem] leading-5 font-semibold",
        tones[tone],
        className,
      )}
    >
      {tone === "store" && <span aria-hidden className="losange bg-ink! text-[0.6rem]" />}
      {children}
    </span>
  );
}
