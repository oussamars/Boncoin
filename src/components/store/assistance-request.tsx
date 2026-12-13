"use client";
import { useActionState, useEffect, useRef } from "react";
import { Hand, X } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { askForAssistance, type AssistanceState } from "./assistance-actions";

/** Native command attributes (not yet in React's types): the dialog opens and closes before hydration too. */
const OPEN = { commandfor: "assistance-dialog", command: "show-modal" } as Record<string, string>;
const CLOSE = { commandfor: "assistance-dialog", command: "close" } as Record<string, string>;

/**
 * "Demander un vendeur" in store mode. An explicit confirmation says what really happens: the request joins a
 * demo-only queue shown in the admin, and no salesperson is notified. Works without JavaScript (plain form post).
 */
export function AssistanceRequest({ productId, productTitle }: { productId: string; productTitle: string }) {
  const [state, action, pending] = useActionState<AssistanceState, FormData>(askForAssistance, { ok: false, message: null });
  const dialog = useRef<HTMLDialogElement>(null);

  // Close the confirmation once the server has answered; the answer shows next to the button.
  useEffect(() => {
    if (state.message) dialog.current?.close();
  }, [state]);

  return (
    <div className="mt-3">
      <button
        type="button"
        {...OPEN}
        onClick={() => {
          if (dialog.current && !dialog.current.open) dialog.current.showModal();
        }}
        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-(--radius-control) border border-ink px-3 text-sm font-semibold hover:bg-sand"
      >
        <Hand aria-hidden size={16} />
        Demander un vendeur
      </button>
      <p role="status" className={state.message ? (state.ok ? "mt-2 text-sm" : "mt-2 text-sm text-danger") : "sr-only"}>
        {state.message}
      </p>

      <dialog
        id="assistance-dialog"
        ref={dialog}
        aria-labelledby="assistance-title"
        aria-describedby="assistance-desc"
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-(--radius-frame) bg-paper p-0 text-ink shadow-pop backdrop:bg-ink/40"
      >
        <form action={action} className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="assistance-title" className="type-h3">
              Demander un vendeur
            </h2>
            <button type="button" {...CLOSE} onClick={() => dialog.current?.close()} className="-m-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-(--radius-control) hover:bg-sand">
              <X aria-hidden size={20} />
              <span className="sr-only">Fermer</span>
            </button>
          </div>
          <div id="assistance-desc" className="mt-2 space-y-2 text-[0.9375rem]">
            <p>
              Pour : <strong className="font-semibold">{productTitle}</strong>
            </p>
            <p>
              <strong className="font-semibold">Démonstration :</strong> la demande s&apos;ajoute à une file visible dans l&apos;espace d&apos;administration.
              Aucun vendeur n&apos;est réellement prévenu. En magasin, adressez-vous à l&apos;accueil.
            </p>
            <p className="text-sm text-muted">Aucune donnée personnelle n&apos;est demandée ni enregistrée.</p>
          </div>
          <input type="hidden" name="productId" value={productId} />
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
              {pending ? "Envoi…" : "Envoyer la demande"}
            </button>
            <button type="button" {...CLOSE} onClick={() => dialog.current?.close()} className={buttonClass("secondary", "md")}>
              Annuler
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
