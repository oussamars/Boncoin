"use client";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { testGemini, type PingState } from "./actions";

const HINTS: Record<number, string> = {
  400: "Clé refusée par Google : vérifiez sa valeur dans Vercel (sans espace ni guillemets), puis redéployez.",
  403: "Clé sans accès à l'API Gemini : vérifiez-la dans Google AI Studio.",
  404: "Modèle inconnu : vérifiez GEMINI_MODEL, ou retirez-le pour utiliser le modèle par défaut.",
  429: "Quota atteint : l'assistant répond en mode démo en attendant (clé payante conseillée pour une présentation).",
  503: "Google est surchargé : réessayez dans un instant.",
};

export function TestGemini({ disabled }: { disabled: boolean }) {
  const [state, action, pending] = useActionState<PingState>(testGemini, { done: false, error: null });
  return (
    <form action={action} className="mt-4">
      <button type="submit" disabled={disabled || pending} className={buttonClass("secondary", "md")}>
        {pending ? "Test en cours…" : "Tester Gemini"}
      </button>
      {disabled && <p className="mt-2 text-sm text-muted">Le test demande une clé GEMINI_API_KEY sur ce déploiement.</p>}
      <div role="status" className="mt-3 text-[0.9375rem]">
        {state.error && <p className="text-danger">{state.error}</p>}
        {state.done &&
          (state.ok ? (
            <p>
              <strong className="font-semibold">Gemini répond</strong> (HTTP {state.status}, {state.ms} ms, modèle {state.model}).
            </p>
          ) : (
            <p className="text-danger">
              <strong className="font-semibold">Échec{state.status ? ` HTTP ${state.status}` : ""}</strong>
              {state.googleStatus && ` (${state.googleStatus})`}
              {state.message && ` : ${state.message}`}
              {HINTS[state.status] && <span className="mt-1 block text-ink">{HINTS[state.status]}</span>}
            </p>
          ))}
      </div>
    </form>
  );
}
