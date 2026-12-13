import { TriangleAlert } from "lucide-react";
import { labelAddressProblem } from "@/lib/qr/url";

/** Shown before anyone prints labels that a phone could not open. */
export function LabelAddressWarning() {
  const problem = labelAddressProblem();
  if (!problem) return null;
  return (
    <div role="alert" className="mt-4 flex max-w-3xl gap-3 rounded-(--radius-control) border border-danger bg-white p-4 print:hidden">
      <TriangleAlert aria-hidden size={20} className="mt-0.5 shrink-0 text-danger" />
      <p className="text-[0.9375rem]">
        <strong className="font-semibold">N&apos;imprimez pas encore.</strong> {problem} Définissez l&apos;adresse publique du site, reconstruisez, puis imprimez.
      </p>
    </div>
  );
}
