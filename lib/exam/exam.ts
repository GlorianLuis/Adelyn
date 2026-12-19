import { shuffle } from "../decks/review.ts";
import type { Card, Deck, Review } from "../decks/types.ts";
import { isRight } from "../quiz/grade.ts";

/** A copy of the question, so an edit or a sync can't change an exam halfway. */
export type ExamItem = { deckId: string; card: Card; options: string[] };
export type Exam = {
  id: string; startedAt: number;
  /** A moment on the clock, so a refresh can't add time. 0 means no limit. */
  end: number;
  items: ExamItem[];
  /** One per question. Empty means not answered. */
  given: string[];
  at: number;
  /** Set when it's over. "before" has the reviews from before it, and "fixed" the typed answers marked right afterward. */
  done?: { seconds: number; before: Record<string, Review>; fixed: string[] };
};
/** What's kept for good. */
export type ExamResult = { id: string; when: string; right: number; of: number; seconds: number; decks: string[] };

/** Takes turns between the decks, so a big one can't crowd out a small one. 0 means every question. */
export function pickExam(decks: Deck[], size: number): ExamItem[] {
  const piles = shuffle(decks).map((deck) => shuffle(deck.questions).map((card) => ({ deckId: deck.id, card, options: card.kind === "choice" ? shuffle([card.answer, ...card.wrong]) : [] })));
  const all: ExamItem[] = [];
  for (let i = 0; piles.some((p) => i < p.length); i++) for (const pile of piles) if (pile[i]) all.push(pile[i]);
  return shuffle(size ? all.slice(0, size) : all);
}

export const newExam = (id: string, items: ExamItem[], secondsEach: number, now: number): Exam =>
  ({ id, startedAt: now, end: secondsEach ? now + items.length * secondsEach * 1000 : 0, items, given: items.map(() => ""), at: 0 });

export const isOver = (exam: Exam, now: number) => !exam.done && exam.end > 0 && now >= exam.end;
export const answered = (exam: Exam) => exam.given.filter((g) => g.trim()).length;

export function isItemRight(exam: Exam, i: number) {
  const { card } = exam.items[i], given = exam.given[i];
  if (!given.trim()) return false;
  return !!exam.done?.fixed.includes(card.id) || (card.kind === "choice" ? given === card.answer : isRight(card, given));
}

/** The score, and each deck's own part of it. A question left empty counts as wrong. */
export function grade(exam: Exam) {
  const decks = new Map<string, { right: number; of: number }>();
  let right = 0;
  exam.items.forEach(({ deckId }, i) => {
    const part = decks.get(deckId) ?? { right: 0, of: 0 }, ok = isItemRight(exam, i) ? 1 : 0;
    right += ok;
    decks.set(deckId, { right: part.right + ok, of: part.of + 1 });
  });
  return { right, of: exam.items.length, decks };
}

export const secondsText = (seconds: number) => (seconds < 60 ? `${seconds} sec` : `${Math.round(seconds / 60)} min`);

export function isResult(v: unknown): v is ExamResult {
  const r = v as ExamResult;
  return !!r && typeof r.id === "string" && typeof r.when === "string" && [r.right, r.of, r.seconds].every(Number.isFinite) && Array.isArray(r.decks) && r.decks.every((d) => typeof d === "string");
}

/** A loose check for what the browser had saved. */
export function isExam(v: unknown): v is Exam {
  const e = v as Exam;
  return !!e && typeof e.id === "string" && Number.isFinite(e.startedAt) && Number.isFinite(e.end) && Array.isArray(e.items) && e.items.length > 0 && e.items.every((i) => !!i?.card?.question && Array.isArray(i.options))
    && Array.isArray(e.given) && e.given.length === e.items.length && e.given.every((g) => typeof g === "string") && Number.isInteger(e.at) && e.at >= 0 && e.at < e.items.length;
}
