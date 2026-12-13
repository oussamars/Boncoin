"use client";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";

/** Shares the canonical online URL (never the store-mode URL). */
export function ShareButton({ path, title }: { path: string; title: string }) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = new URL(path, window.location.origin).toString();
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch (err) {
        if ((err as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt("Copiez ce lien :", url);
    }
  }
  return (
    <button type="button" onClick={share} className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-medium text-ink underline-offset-4 hover:underline">
      {copied ? <Check aria-hidden size={18} className="text-success" /> : <Share2 aria-hidden size={18} />}
      <span aria-live="polite">{copied ? "Lien copié" : "Partager"}</span>
    </button>
  );
}
