"use client";
import { useActionState } from "react";
import { buttonClass } from "@/components/ui/button";
import { login, type LoginState } from "../actions";

const field =
  "mt-1 h-12 w-full rounded-(--radius-control) border border-line bg-white px-4 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy aria-invalid:border-danger";

export function LoginForm({ suite }: { suite?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null, email: "" });
  return (
    <form action={action} className="mt-6 space-y-4">
      {suite && <input type="hidden" name="suite" value={suite} />}
      <div>
        <label htmlFor="email" className="font-medium">
          Adresse e-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required defaultValue={state.email} aria-invalid={!!state.error} aria-describedby="login-error" className={field} />
      </div>
      <div>
        <label htmlFor="password" className="font-medium">
          Mot de passe
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required aria-invalid={!!state.error} aria-describedby="login-error" className={field} />
      </div>
      <p id="login-error" role="alert" className="min-h-6 text-sm text-danger">
        {state.error}
      </p>
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
