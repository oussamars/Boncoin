import Link from "next/link";
import { Suspense } from "react";
import { Wordmark } from "@/components/ui/wordmark";
import { requireAdmin } from "@/lib/admin/session";
import { logout } from "../actions";
import { AdminNav } from "./admin-nav";

/** Signed-in area. Each page and action checks the session again: this layout is not the only gate. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#admin-contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-50 focus:rounded-(--radius-control) focus:bg-yellow focus:px-4 focus:py-3 focus:font-semibold focus:text-ink"
      >
        Aller au contenu
      </a>
      <header className="border-b border-line bg-white print:hidden">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Wordmark />
            <span className="rounded-(--radius-tag) border border-line px-1.5 py-0.5 text-[0.8125rem] font-semibold text-muted">Admin démo</span>
          </div>
          <AdminNav />
          <div className="ms-auto flex items-center gap-4 text-[0.9375rem]">
            <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
              Voir la boutique
            </Link>
            <form action={logout}>
              <button type="submit" className="inline-flex min-h-11 cursor-pointer items-center font-semibold underline underline-offset-4">
                Se déconnecter
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="admin-contenu" className="mx-auto max-w-7xl px-4 pt-6 pb-16 sm:px-6 print:max-w-none print:p-0">
        <Suspense fallback={<p className="text-muted">Chargement…</p>}>
          <Gate>{children}</Gate>
        </Suspense>
      </main>
    </>
  );
}

async function Gate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}
