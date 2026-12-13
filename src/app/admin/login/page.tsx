import type { Metadata } from "next";
import { Suspense } from "react";
import { Wordmark } from "@/components/ui/wordmark";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Connexion" };

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5 py-12">
      <Wordmark />
      <h1 className="type-h2 mt-8">Administration</h1>
      <p className="mt-2 text-[0.9375rem] text-muted">Catalogue de démonstration : les modifications portent sur des produits fictifs.</p>
      <Suspense fallback={<div className="mt-6 h-72" />}>
        <LoginFormWithReturn searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginFormWithReturn({ searchParams }: { searchParams: PageProps<"/admin/login">["searchParams"] }) {
  const suite = (await searchParams).suite;
  return <LoginForm suite={typeof suite === "string" ? suite : undefined} />;
}
