import type { Card, Deck, Review } from "./types.ts";

// Days to wait after each right answer in a row. A miss goes back to the start.
export const WAIT = [0, 1, 3, 7, 14, 30];

export function addDays(day: string, days: number) {
  const d = new Date(`${day}T12:00`);
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-CA");
}

/** "shaky" is a right answer that was a guess or used a hint. It comes back tomorrow, as if hardly learned (ark, 2026-12-19). */
export function nextReview(before: Review | undefined, right: boolean, today: string, at: number, shaky = false): Review {
  const since = before ? before.since : today, first = since ? { since } : {};
  if (!right) return { box: 0, due: today, at, ...first, left: TO_FIX };
  if (shaky) {
    return { box: Math.min(before?.box ?? 0, 1), due: addDays(today, 1), at, ...first, left: timesLeft(before) };
  }
  const left = Math.max(0, timesLeft(before) - 1), still = left ? { left } : {};
  // Extra practice before a question is due doesn't push it further away.
  if (before && before.due > today) return { box: before.box, due: before.due, at, ...first, ...still };
  const box = Math.min((before?.box ?? 0) + 1, WAIT.length - 1);
  return { box, due: addDays(today, WAIT[box]), at, ...first, ...still };
}

export const shuffle = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);
/** Part of a whole deck. The ones answered longest ago go first, so a few rounds get through all of it. */
export const oneRound = (deck: Deck, size: number) =>
  (size ? shuffle(deck.questions).sort((a, b) => (deck.review[a.id]?.at ?? 0) - (deck.review[b.id]?.at ?? 0)).slice(0, size) : deck.questions);

/** A missed question needs this many right answers to leave the mistakes list (ark, 2026-12-19). */
const TO_FIX = 2;
export const timesLeft = (review: Review | undefined) => review?.left ?? (review?.box === 0 ? TO_FIX : 0);
export const mistakes = (deck: Deck): Card[] => deck.questions.filter((c) => timesLeft(deck.review[c.id]) > 0);

/** What to study now: missed questions first, then the ones due, then new ones in lesson order. */
export function dueCards(deck: Deck, today: string): Card[] {
  const rank = (c: Card) => { const r = deck.review[c.id]; return !r ? 2 : timesLeft(r) ? 0 : 1; };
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
