import type { ProductCardData } from "@/lib/catalog/types";

export const QUESTION_MAX = 400;

/** A product shown in an answer: always a real catalogue card (id, price and stock come from the database). */
export interface AnswerProduct {
  card: ProductCardData;
  /** Why it is shown, computed in code ("−1 500 DH", "450 L : dans la fourchette"). */
  note: string;
}

export interface AssistantAnswer {
  /** "demo": rule-based answers, labelled "Mode démo". "ia": a language model using the same catalogue tools. */
  mode: "demo" | "ia";
  intent: string;
  paragraphs: string[];
  products: AnswerProduct[];
  /** Follow-up questions offered as buttons. */
  followUps: string[];
  /** Search link offered when the question is better answered by browsing. */
  searchQuery: string | null;
}
