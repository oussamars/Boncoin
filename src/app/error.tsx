"use client";
import Link from "next/link";
import { useEffect } from "react";
import { buttonClass } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <Container className="py-16 lg:py-24">
      <span aria-hidden className="losange text-[1.25rem]" />
      <h1 className="type-h1 mt-4">Un problème est survenu</h1>
      <p className="mt-3 max-w-xl text-[1.0625rem] text-muted">
        La page n&apos;a pas pu s&apos;afficher. Réessayez : si le problème continue, revenez à l&apos;accueil.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={buttonClass("primary", "md")}>Réessayer</button>
        <Link href="/" className={buttonClass("secondary", "md")}>Retour à l&apos;accueil</Link>
      </div>
    </Container>
  );
}
