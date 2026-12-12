"use client";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { resetEvents, type ResetState } from "./actions";

export function ResetForm() {
  const [state, action, pending] = useActionState<ResetState, FormData>(resetEvents, { ok: true, message: null });
  return (
    <form action={action} className="mt-3">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.9375rem]">
        <input type="checkbox" name="confirm" value="oui" className="size-5 accent-navy" />
        Je confirme : supprimer tous les événements enregistrés (scans, vues, comparaisons, ajouts au panier, commandes comptées).
      </label>
      <button type="submit" disabled={pending} className={buttonClass("secondary", "md", "mt-2")}>
        {pending ? "Suppression…" : "Remettre les compteurs à zéro"}
      </button>
      <p role="status" className={cx("mt-2 min-h-6 text-sm", state.ok ? "text-success" : "text-danger")}>
        {state.message}
      </p>
    </form>
  );
}
