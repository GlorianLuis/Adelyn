import { streakOf } from "../streak/streak.ts";
import type { Deck } from "../decks/types.ts";
import { deckStats } from "./stats.ts";

const STREAKS = [3, 7, 14, 30, 60, 100, 200, 365], KNOWN = [10, 25, 50, 100, 250, 500, 1000];
/** A smaller deck is too quick to finish to be a milestone. */
const REAL_DECK = 5;

type Data = { decks: Deck[]; streakDays: string[]; today: string; /** The day each one was celebrated, by id. */ milestones: Record<string, string> };

function reach({ decks, streakDays, today }: Data) {
  const stats = decks.map(deckStats);
  return { streak: streakOf(streakDays, today).best, known: stats.reduce((n, s) => n + s.known, 0), done: stats.filter((s) => s.share === 1 && s.deck.questions.length >= REAL_DECK) };
}

/** Reached but not celebrated yet. */
export function newMilestones(data: Data): string[] {
  const { streak, known, done } = reach(data);
  return [...STREAKS.filter((n) => n <= streak).map((n) => `streak-${n}`), ...KNOWN.filter((n) => n <= known).map((n) => `known-${n}`), ...done.map((s) => `deck-${s.deck.id}`)]
    .filter((id) => !data.milestones[id]);
}

/** Only the highest of each kind. Reaching 25 says enough without 10. */
export const highest = (ids: string[]) => {
  const top = (kind: string) => ids.filter((id) => id.startsWith(kind)).sort((a, b) => Number(b.slice(kind.length)) - Number(a.slice(kind.length))).slice(0, 1);
  return [...ids.filter((id) => id.startsWith("deck-")), ...top("streak-"), ...top("known-")];
};

/** Undefined for a deck that was deleted since. */
export function milestoneText(id: string, decks: Deck[]): { title: string; text: string } | undefined {
  const [kind] = id.split("-", 1), rest = id.slice(kind.length + 1);
  if (kind === "streak") return { title: `${rest}-day streak`, text: "You reached your goal day after day." };
  if (kind === "known") return { title: `${rest} questions known`, text: "Each one was right on two different days." };
  const deck = decks.find((d) => d.id === rest);
  return deck && { title: `All of ${deck.name}`, text: "You know every question in this deck." };
}

/** The next one of each kind, and how far along it is. */
export function nextMilestones(data: Data) {
  const { known } = reach(data), streak = streakOf(data.streakDays, data.today).n;
  const next = (title: string, steps: number[], kind: string, now: number) => {
    const of = steps.find((n) => !data.milestones[`${kind}-${n}`] && n > now);
    return of ? [{ title: `${of}${title}`, now, of }] : [];
  };
  return [...next("-day streak", STREAKS, "streak", streak), ...next(" questions known", KNOWN, "known", known)];
}

/** The first day wins when two devices both have one. */
export function joinMilestones(a: Data["milestones"], b: Data["milestones"]) {
  const out = { ...a };
  for (const [id, day] of Object.entries(b)) if (!out[id] || day < out[id]) out[id] = day;
  return Object.fromEntries(Object.entries(out).sort(([x], [y]) => x.localeCompare(y)));
}
