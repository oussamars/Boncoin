"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

/** Height kept clear at the bottom of a phone screen: the bottom navigation (4rem) and this bar (4.5rem). */
const BOTTOM_CLEAR_REM = 8.5;

/**
 * True while the referenced element is off screen, or hidden under the sticky header or the bottom navigation, so
 * the bar only steps aside once the original can really be tapped. Starts false (no bar before the first measure),
 * so the server and the first client render agree.
 */
export function useOutOfView<T extends Element>() {
  const ref = useRef<T>(null);
  const [out, setOut] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const header = document.querySelector("header");
    const top = header && getComputedStyle(header).position === "sticky" ? Math.round(header.getBoundingClientRect().height) : 0;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const bottom = Math.round(BOTTOM_CLEAR_REM * rem);
    const observer = new IntersectionObserver(([entry]) => setOut(!entry.isIntersecting), { threshold: 0, rootMargin: `-${top}px 0px -${bottom}px 0px` });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, out] as const;
}

/**
 * Phones only (below lg): the page's main action, fixed above the bottom navigation while the original is off screen.
 * While shown it marks <html data-buybar>, so the comparison tray and the end of the page move up instead of hiding
 * behind it. Rendered at the end of <body>: a top-level landmark, outside <main> and outside the block it repeats.
 */
export function StickyActionBar({ show, label, children }: { show: boolean; label: string; children: ReactNode }) {
  useEffect(() => {
    if (!show) return;
    const root = document.documentElement;
    root.dataset.buybar = "";
    return () => {
      delete root.dataset.buybar;
    };
  }, [show]);
  // Only after an effect has run (show starts false), so document exists.
  if (!show) return null;
  return createPortal(
    <aside
      aria-label={label}
      className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-line bg-paper/95 backdrop-blur-sm motion-safe:animate-[sheet-in_160ms_var(--ease-out-soft)] lg:hidden"
    >
      <div className="mx-auto flex max-w-xl items-center gap-3 px-4 py-2">{children}</div>
    </aside>,
    document.body,
  );
}
