import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/admin/session";
import { assistantStatus } from "@/lib/assistant/mode";
import { sslModeOf } from "@/lib/db-ssl";
import { labelAddressProblem } from "@/lib/qr/url";
import { TestGemini } from "./test-gemini";

export const metadata: Metadata = { title: "Diagnostic" };

export default function DiagnosticPage() {
  return (
    <Suspense fallback={<p className="text-muted">Lecture de la configuration…</p>}>
      <Diagnostic />
    </Suspense>
  );
}

const FORCED = { absent: "non défini", demo: "demo (mode démo forcé)", ia: "ia", autre: "valeur inattendue (ignorée)" } as const;

function Row({ label, value, ok }: { label: string; value: React.ReactNode; ok?: boolean }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[14rem_1fr] sm:gap-4">
      <dt className="font-medium">{label}</dt>
      <dd className={ok === false ? "text-danger" : undefined}>{value}</dd>
    </div>
  );
}

async function Diagnostic() {
  await requireAdmin("/admin/diagnostic");
  await connection();
  const assistant = assistantStatus();
  const ssl = sslModeOf(process.env.DATABASE_URL);
  const labels = labelAddressProblem();
  const commit = process.env.VERCEL_GIT_COMMIT_SHA;
  return (
    <>
      <h1 className="type-h2">Diagnostic</h1>
      <p className="mt-1 max-w-3xl text-[0.9375rem] text-muted">
        Configuration lue par ce déploiement, au moment de l&apos;affichage. Aucune valeur secrète n&apos;est affichée : seulement si elle est présente.
      </p>

      <section aria-labelledby="diag-assistant" className="mt-6 rounded-(--radius-frame) border border-line bg-white p-5">
        <h2 id="diag-assistant" className="type-h3">
          Assistant
        </h2>
        <dl className="mt-2 divide-y divide-line">
          <Row label="Mode utilisé" value={assistant.mode === "ia" ? "Assistant IA (Gemini)" : "Mode démo (règles, sans IA)"} />
          <Row label="Clé GEMINI_API_KEY" value={assistant.keyPresent ? "présente" : "absente sur ce déploiement"} ok={assistant.keyPresent} />
          <Row label="ASSISTANT_MODE" value={FORCED[assistant.forced]} ok={assistant.forced !== "demo"} />
          <Row label="Modèle" value={assistant.model} />
        </dl>
        {!assistant.keyPresent && (
          <p className="mt-3 text-[0.9375rem]">
            Dans Vercel : Settings → Environment Variables, vérifiez le nom exact GEMINI_API_KEY et que « Production » est coché, puis redéployez (une
            variable ajoutée ou modifiée ne s&apos;applique qu&apos;aux nouveaux déploiements).
          </p>
        )}
        <TestGemini disabled={!assistant.keyPresent} />
      </section>

      <section aria-labelledby="diag-deploy" className="mt-6 rounded-(--radius-frame) border border-line bg-white p-5">
        <h2 id="diag-deploy" className="type-h3">
          Déploiement
        </h2>
        <dl className="mt-2 divide-y divide-line">
          <Row label="Environnement" value={process.env.VERCEL_ENV ?? "local (hors Vercel)"} />
          <Row label="Commit" value={commit ? <code>{commit.slice(0, 7)}</code> : "inconnu (hors Vercel)"} />
          <Row label="Région des fonctions" value={process.env.VERCEL_REGION ?? "inconnue (hors Vercel)"} />
          <Row
            label="Adresse des étiquettes"
            value={process.env.NODE_ENV !== "production" ? "contrôlée seulement sur un build de production" : (labels ?? "adresse publique correcte")}
            ok={!labels}
          />
        </dl>
      </section>

      <section aria-labelledby="diag-db" className="mt-6 rounded-(--radius-frame) border border-line bg-white p-5">
        <h2 id="diag-db" className="type-h3">
          Base de données
        </h2>
        <dl className="mt-2 divide-y divide-line">
          <Row label="Chiffrement (sslmode)" value={`${ssl.mode ?? "non défini"} : ${ssl.note}`} ok={ssl.ok} />
        </dl>
      </section>
    </>
  );
}
