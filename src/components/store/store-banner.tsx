import { Container } from "@/components/ui/container";
import { getStoreMode } from "@/lib/store-mode";
import { LeaveStoreMode } from "./leave-store-mode";
import { getDictionary } from "@/lib/i18n";

const t = getDictionary().chrome.storeBanner;

/** Shown while a store visit lasts (after scanning a label). Presentation only: not proof of presence. */
export async function StoreBanner() {
  const store = await getStoreMode();
  if (!store) return null;
  return (
    <section aria-label={t.label} className="border-b border-line bg-sand">
      <Container className="flex items-center justify-between gap-4 py-1.5">
        <p className="flex min-w-0 items-center gap-2.5 text-[0.9375rem]">
          <span aria-hidden className="losange shrink-0" />
          <span>
            <strong className="font-semibold">
              {t.title} — {store.city}
            </strong>
            <span className="text-muted max-sm:hidden">{t.detail}</span>
          </span>
        </p>
        <LeaveStoreMode className="shrink-0 text-[0.9375rem]">
          <span className="sm:hidden">{t.leaveShort}</span>
          <span className="max-sm:hidden">{t.leave}</span>
        </LeaveStoreMode>
      </Container>
    </section>
  );
}
