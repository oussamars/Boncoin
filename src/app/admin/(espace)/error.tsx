"use client";
import Link from "next/link";
import { useEffect } from "react";
import { buttonClass } from "@/components/ui/button";

/** Inside the admin frame (header and sign-out stay usable). */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="max-w-xl py-10">
      <h1 className="type-h2">Un problème est survenu</h1>
      <p className="mt-2 text-muted">La page n&apos;a pas pu se charger (base de données indisponible ou élément supprimé entre-temps). Réessayez.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className={buttonClass("primary", "md")}>
          Réessayer
        </button>
        <Link href="/admin/products" className={buttonClass("secondary", "md")}>
          Liste des produits
        </Link>
      </div>
    </div>
  );
}
