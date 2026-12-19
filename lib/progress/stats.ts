import { addDays, timesLeft } from "../decks/review.ts";
import { dayTotal, type DayLog, type Log } from "../decks/log.ts";
import type { Deck } from "../decks/types.ts";

export type DeckStats = { deck: Deck; known: number; learning: number; missed: number; fresh: number; share: number };

/** "Known" means right on at least two separate days. "share" is how much of the deck that is. */
export function deckStats(deck: Deck): DeckStats {
  const out = { deck, known: 0, learning: 0, missed: 0, fresh: 0 };
  for (const q of deck.questions) {
    const review = deck.review[q.id];
    if (!review) out.fresh++; else if (timesLeft(review)) out.missed++; else if (review.box >= 2) out.known++; else out.learning++;
  }
  return { ...out, share: deck.questions.length ? out.known / deck.questions.length : 0 };
}
/** Weakest first, so what needs work is at the top. */
export const rankDecks = (decks: Deck[]) => decks.map(deckStats).sort((a, b) => a.share - b.share || b.missed - a.missed || a.deck.name.localeCompare(b.deck.name));

type Data = { decks: Deck[]; log: Log };
/** A day's answers. Days from before the log existed use the finished sessions. */
export function dayOf({ decks, log }: Data, day: string): DayLog {
  if (log[day]) return dayTotal(log, day);
  const sessions = decks.flatMap((d) => d.sessions.filter((s) => s.when === day));
  return { n: sessions.reduce((n, s) => n + s.of, 0), right: sessions.reduce((n, s) => n + s.right, 0), focus: 0 };
}
export const lastDays = (data: Data, today: string, length: number) => Array.from({ length }, (_, i) => addDays(today, i - length + 1)).map((day) => ({ day, ...dayOf(data, day) }));
export const sum = (days: DayLog[]) => days.reduce((a, b) => ({ n: a.n + b.n, right: a.right + b.right, focus: a.focus + b.focus }), { n: 0, right: 0, focus: 0 });

/** One score per studied day, oldest first. */
export function scores(decks: Deck[], most = 30) {
  const byDay = new Map<string, { right: number; of: number }>();
  for (const s of decks.flatMap((d) => d.sessions)) {
    const day = byDay.get(s.when) ?? { right: 0, of: 0 };
    byDay.set(s.when, { right: day.right + s.right, of: day.of + s.of });
  }
  return [...byDay].filter(([, s]) => s.of > 0).sort(([a], [b]) => a.localeCompare(b)).slice(-most).map(([day, s]) => ({ day, ...s, percent: Math.round((s.right / s.of) * 100) }));
}
