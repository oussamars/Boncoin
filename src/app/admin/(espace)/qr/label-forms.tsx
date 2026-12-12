"use client";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { createLabelAction, remapLabelAction, type LabelState } from "./actions";

const input =
  "h-11 w-40 rounded-(--radius-control) border border-line bg-white px-3 text-base uppercase focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger";

function Message({ id, state }: { id: string; state: LabelState }) {
  return (
    <p id={id} role="status" className={cx("mt-1 min-h-6 text-sm", state.ok ? "text-success" : "text-danger")}>
      {state.message}
    </p>
  );
}

export function CreateLabelForm() {
  const [state, action, pending] = useActionState<LabelState, FormData>(createLabelAction, { ok: true, message: null });
  return (
    <form action={action}>
      <label htmlFor="new-sku" className="block font-medium">
        Nouvelle étiquette pour le produit
      </label>
      <div className="mt-1 flex flex-wrap gap-3">
        <input id="new-sku" name="sku" required maxLength={30} placeholder="BC-0034" defaultValue={state.ok ? "" : state.sku} aria-invalid={!state.ok} aria-describedby="new-sku-msg" autoComplete="off" className={input} />
        <button type="submit" disabled={pending} className={buttonClass("primary", "md")}>
          {pending ? "Création…" : "Créer l'étiquette"}
        </button>
      </div>
      <Message id="new-sku-msg" state={state} />
    </form>
  );
}

export function RemapForm({ code }: { code: string }) {
  const [state, action, pending] = useActionState<LabelState, FormData>(remapLabelAction, { ok: true, message: null });
  const id = `remap-${code}`;
  return (
    <form action={action} className="mt-2">
      <input type="hidden" name="code" value={code} />
      <label htmlFor={id} className="block text-sm font-medium">
        Référence du nouveau produit
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input id={id} name="sku" required maxLength={30} placeholder="BC-0034" defaultValue={state.ok ? "" : state.sku} aria-invalid={!state.ok} aria-describedby={`${id}-msg`} autoComplete="off" className={input} />
        <button type="submit" disabled={pending} className={buttonClass("secondary", "md")}>
          {pending ? "…" : "Réaffecter"}
        </button>
      </div>
      <Message id={`${id}-msg`} state={state} />
    </form>
  );
}
