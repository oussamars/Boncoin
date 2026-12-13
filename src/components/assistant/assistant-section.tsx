import { Sparkles } from "lucide-react";
import { connection } from "next/server";
import { Suspense, type ComponentProps } from "react";
import { assistantMode } from "@/lib/assistant/mode";
import { AssistantPanel } from "./assistant-panel";

type Props = Omit<ComponentProps<typeof AssistantPanel>, "ai">;

/**
 * The assistant panel, with its mode read on each request: the label and the privacy notice ("Mode démo" or
 * "Assistant IA", questions sent to Google or not) always match what the server does, even on prerendered pages.
 */
export function AssistantSection(props: Props) {
  return (
    <Suspense fallback={<AssistantPlaceholder title={props.title} />}>
      <LiveAssistant {...props} />
    </Suspense>
  );
}

async function LiveAssistant(props: Props) {
  await connection();
  return <AssistantPanel {...props} ai={assistantMode() === "ia"} />;
}

/** Same frame and title while the panel streams in; no controls until they work. */
function AssistantPlaceholder({ title }: { title: string }) {
  return (
    <section id="assistant" aria-busy="true" aria-label={title} className="scroll-mt-36 rounded-(--radius-frame) border border-line bg-white p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <Sparkles aria-hidden size={20} className="text-navy" />
        <p className="type-h3">{title}</p>
      </div>
      <div className="mt-4 h-40 animate-pulse rounded-(--radius-control) bg-sand motion-reduce:animate-none" />
    </section>
  );
}
