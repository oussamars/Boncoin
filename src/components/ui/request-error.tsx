import { buttonClass } from "./button";

/** Inline error for a failed client request, with a retry action (no full page reload needed). */
export function RequestErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-(--radius-control) border border-danger px-4 py-3">
      <p className="min-w-0 flex-1 text-danger">{message}</p>
      <button type="button" onClick={onRetry} className={buttonClass("secondary", "md")}>
        Réessayer
      </button>
    </div>
  );
}
