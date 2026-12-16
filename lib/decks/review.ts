import type { Card, Deck, Review } from "./types.ts";

// Days to wait after each right answer in a row. A miss goes back to the start.
const WAIT = [0, 1, 3, 7, 14, 30];

export function addDays(day: string, days: number) {
  const d = new Date(`${day}T12:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

export function nextReview(before: Review | undefined, right: boolean, today: string, at: number): Review {
  if (!right) return { box: 0, due: today, at };
  // Extra practice before a question is due doesn't push it further away.
  if (before && before.due > today) return { ...before, at };
  const box = Math.min((before?.box ?? 0) + 1, WAIT.length - 1);
  return { box, due: addDays(today, WAIT[box]), at };
}

/** What to study now: missed questions first, then the ones due, then new ones in lesson order. */
export function dueCards(deck: Deck, today: string): Card[] {
  const rank = (c: Card) => { const r = deck.review[c.id]; return !r ? 2 : r.box === 0 ? 0 : 1; };
  return deck.questions.filter((c) => !deck.review[c.id] || deck.review[c.id].due <= today)
    .map((c, i) => ({ c, i })).sort((a, b) => rank(a.c) - rank(b.c) || (deck.review[a.c.id]?.due ?? "").localeCompare(deck.review[b.c.id]?.due ?? "") || a.i - b.i)
    .map(({ c }) => c);
}

/** The next day a question comes due, when nothing is due now. */
export const nextDue = (deck: Deck) => deck.questions.map((c) => deck.review[c.id]?.due).filter(Boolean).sort()[0];

/** An unfinished session, without questions that were deleted since. Null when there is nothing left to resume. */
export function resumable(deck: Deck) {
  if (!deck.progress) return null;
  const { ids, right } = deck.progress;
  const kept = ids.map((id, i) => ({ id, i })).filter(({ id }) => deck.questions.some((c) => c.id === id));
  const answered = kept.filter(({ i }) => i < right.length);
  return answered.length === kept.length ? null : { ids: kept.map(({ id }) => id), right: answered.map(({ i }) => right[i]) };
}
