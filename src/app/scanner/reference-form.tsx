"use client";
import { useActionState, useState } from "react";
import { buttonClass } from "@/components/ui/button";
import { lookupReference, type LookupState } from "./actions";

export function ReferenceForm() {
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupReference, { error: null });
  // Controlled: React resets uncontrolled fields after an action, which would erase the reference to correct.
  const [value, setValue] = useState("");
  return (
    <form action={action} className="mt-4">
      <div className="flex flex-wrap gap-3">
        <label htmlFor="ref" className="sr-only">Référence ou code de l&apos;étiquette</label>
        <input
          id="ref"
          name="ref"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
          maxLength={20}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="BC-0034"
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "ref-error" : undefined}
          className="h-12 w-48 rounded-(--radius-control) border border-line bg-white px-4 text-base uppercase tracking-wide focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger"
        />
        <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
          {pending ? "Recherche…" : "Ouvrir la fiche"}
        </button>
      </div>
      <p id="ref-error" role="alert" className="mt-2 min-h-6 text-sm text-danger">{state.error}</p>
    </form>
  );
}
