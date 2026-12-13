"use client";
import Link from "next/link";
import { useId, useRef, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Frame } from "@/components/ui/frame";
import { Tag } from "@/components/ui/tag";
import { fetchJson, requestErrorMessage } from "@/lib/client/fetch-json";
import { tracksSettled } from "@/lib/client/track";
import { QUESTION_MAX, type AssistantAnswer } from "@/lib/assistant/types";

type Exchange = { id: number; question: string } & ({ state: "pending" } | { state: "done"; answer: AssistantAnswer } | { state: "error"; message: string });

const MAX_SHOWN = 6;
const chip =
  "inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-paper px-4 text-start text-[0.9375rem] hover:border-ink disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Shopping assistant for a product page or a search. Answers come from /api/assistant (catalogue data only).
 * The conversation lives in this component: nothing is saved, it disappears when the page is left.
 */
export function AssistantPanel({
  title,
  intro,
  prompts,
  productId,
  query,
  filtered,
  ai = false,
}: {
  title: string;
  intro: string;
  prompts: readonly string[];
  productId?: string;
  query?: string;
  /** The search page shows filtered results (the assistant says it does not apply the filters). */
  filtered?: boolean;
  /** Answers come from Gemini (with the demo mode as fallback). */
  ai?: boolean;
}) {
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [text, setText] = useState("");
  const nextId = useRef(0);
  const inputId = useId();
  const busy = exchanges.some((e) => e.state === "pending");

  async function ask(question: string) {
    const q = question.trim().slice(0, QUESTION_MAX);
    if (q.length < 2 || busy) return;
    const id = nextId.current++;
    setText("");
    setExchanges((list) => [...list, { id, question: q, state: "pending" as const }].slice(-MAX_SHOWN));
    const settle = (e: Exchange) => setExchanges((list) => list.map((x) => (x.id === id ? e : x)));
    try {
      // Same anonymous session as the page view being recorded (see tracksSettled).
      await tracksSettled();
      const answer = await fetchJson<AssistantAnswer>("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: q, productId, query, filtered }),
      });
      settle({ id, question: q, state: "done", answer });
    } catch (err) {
      settle({ id, question: q, state: "error", message: requestErrorMessage(err, "obtenir une réponse") });
    }
  }

  const last = exchanges.at(-1);
  const followUps = last?.state === "done" ? last.answer.followUps : exchanges.length ? [] : prompts;
  const mode = exchanges.findLast((e) => e.state === "done");

  return (
    <section id="assistant" aria-labelledby={`${inputId}-title`} className="scroll-mt-36 rounded-(--radius-frame) border border-line bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Sparkles aria-hidden size={20} className="text-navy" />
        <h2 id={`${inputId}-title`} className="type-h3">
          {title}
        </h2>
        {(mode?.state === "done" ? mode.answer.mode === "ia" : ai) ? <Tag tone="new">Assistant IA</Tag> : <Tag tone="demo">Mode démo</Tag>}
      </div>
      <p className="mt-1 max-w-2xl text-[0.9375rem] text-muted">{intro}</p>

      {exchanges.length > 0 && (
        <ol aria-live="polite" className="mt-5 space-y-5">
          {exchanges.map((e) => (
            <li key={e.id}>
              <p dir="auto" className="ms-auto w-fit max-w-[85%] rounded-(--radius-control) bg-sand px-4 py-2.5 text-[0.9375rem]">
                <span className="sr-only">Votre question : </span>
                {e.question}
              </p>
              <div className="mt-3 max-w-2xl text-[0.9375rem] leading-relaxed">
                {e.state === "pending" && (
                  <p className="text-muted" role="status">
                    Recherche dans le catalogue…
                  </p>
                )}
                {e.state === "error" && (
                  <div role="alert">
                    <p className="text-danger">{e.message}</p>
                    <Link href={`/search?q=${encodeURIComponent(e.question)}`} className="mt-1 inline-flex min-h-11 items-center font-medium underline underline-offset-4">
                      Chercher dans le catalogue à la place
                    </Link>
                  </div>
                )}
                {e.state === "done" && <Answer answer={e.answer} />}
              </div>
            </li>
          ))}
        </ol>
      )}

      {followUps.length > 0 && (
        <div className="mt-5 flex flex-wrap gap-2" role="group" aria-label="Questions suggérées">
          {followUps.map((p) => (
            <button key={p} type="button" disabled={busy} onClick={() => ask(p)} className={chip}>
              {p}
            </button>
          ))}
        </div>
      )}

      <form
        className="mt-5 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
      >
        <label htmlFor={inputId} className="sr-only">
          Votre question
        </label>
        <input
          id={inputId}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={QUESTION_MAX}
          autoComplete="off"
          placeholder="Posez votre question (français, darija…)"
          className="h-12 min-w-0 flex-1 rounded-(--radius-control) border border-line bg-paper px-4 text-base focus:border-navy focus:outline-none focus-visible:outline-2 focus-visible:outline-navy"
        />
        <button type="submit" disabled={busy || text.trim().length < 2} className={buttonClass("primary", "lg", "px-4")}>
          <Send aria-hidden size={18} />
          <span className="max-sm:sr-only">Envoyer</span>
        </button>
      </form>
      <p className="mt-3 text-sm text-muted">
        {ai
          ? "Réponses rédigées par Gemini (Google) avec les données du catalogue de démonstration : elles peuvent comporter des erreurs, vérifiez la fiche. Votre question est envoyée à Google pour y répondre ; elle n'est pas enregistrée ici. Si l'IA ne répond pas de façon fiable, le mode démo prend le relais."
          : "Mode démo : réponses construites par règles à partir de la fiche et du catalogue de démonstration, sans intelligence artificielle. Les questions ne sont pas enregistrées."}
      </p>
    </section>
  );
}

function Answer({ answer }: { answer: AssistantAnswer }) {
  return (
    <>
      {answer.paragraphs.map((p, i) => (
        <p key={i} dir="auto" className={i ? "mt-2" : undefined}>
          {p}
        </p>
      ))}
      {answer.products.length > 0 && (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {answer.products.map(({ card, note }) => (
            <li key={card.id}>
              <Link href={`/products/${card.slug}`} className="flex items-center gap-3 rounded-(--radius-control) border border-line p-2 hover:border-ink">
                <Frame image={card.image} label={card.title} sizes="56px" ratio="1/1" className="w-14 shrink-0" />
                <span className="min-w-0">
                  <span className="line-clamp-2 font-medium leading-snug">{card.title}</span>
                  <span className="block text-sm text-muted tabular-nums">{note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {answer.searchQuery && (
        <Link href={`/search?q=${encodeURIComponent(answer.searchQuery)}`} className="mt-2 inline-flex min-h-11 items-center font-medium underline underline-offset-4">
          Voir tous les résultats de recherche
        </Link>
      )}
    </>
  );
}
