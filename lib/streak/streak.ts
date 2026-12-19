import { addDays } from "../decks/review.ts";

/** A freeze is earned every 7 days reached in a row, and up to 2 can wait (ark, 2026-12-19). */
export const EARN_EVERY = 7, MOST_FREEZES = 2;
export type Streak = { n: number; best: number; freezes: number; /** Missed days that a freeze covered. */ frozen: string[] };

let last: { reached: string[]; today: string; streak: Streak } | undefined;

/**
 * Walks through every day since the first one. Freezes are worked out from the days
 * themselves and never saved, so two devices always agree. A day covered by a freeze
 * keeps the streak but doesn't add to it.
 */
export function streakOf(reached: string[], today: string): Streak {
  if (last?.reached === reached && last.today === today) return last.streak;
  const on = new Set(reached), streak: Streak = { n: 0, best: 0, freezes: 0, frozen: [] };
  const first = reached.reduce((a, b) => (b < a ? b : a), today);
  for (let day = first; day <= today; day = addDays(day, 1)) {
    if (on.has(day)) {
      streak.best = Math.max(streak.best, ++streak.n);
      if (streak.n % EARN_EVERY === 0) streak.freezes = Math.min(MOST_FREEZES, streak.freezes + 1);
    } else if (day === today) break;
    else if (streak.freezes) { streak.freezes--; streak.frozen.push(day); }
    else streak.n = 0;
  }
  last = { reached, today, streak };
  return streak;
}
