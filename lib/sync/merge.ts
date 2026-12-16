import type { Deck, Shared } from "../decks/types.ts";

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();

function mergeDeck(a: Deck, b: Deck): Deck {
  const newer = b.progressAt > a.progressAt || (b.progressAt === a.progressAt && (b.progress?.length ?? 0) > (a.progress?.length ?? 0)) ? b : a;
  const sessions = [...new Map([...a.sessions, ...b.sessions].map((s) => [s.id, s])).values()]
    .sort((x, y) => y.when.localeCompare(x.when) || y.id.localeCompare(x.id));
  return { ...a, sessions, progress: newer.progress, progressAt: newer.progressAt };
}

/**
 * Joins two devices' data without losing either side. Merging in any order, or
 * more than once, gives the same result, so a repeated or late sync is harmless.
 */
export function merge(a: Shared, b: Shared): Shared {
  const deleted = union(a.deleted, b.deleted);
  const decks = new Map(a.decks.map((d) => [d.id, d]));
  for (const d of b.decks) { const mine = decks.get(d.id); decks.set(d.id, mine ? mergeDeck(mine, d) : d); }

  const today = a.today > b.today ? a.today : b.today;
  const current = [a, b].filter((s) => s.today === today);
  const answered: Record<string, number> = {};
  for (const s of current) for (const [device, n] of Object.entries(s.answered)) answered[device] = Math.max(answered[device] ?? 0, n);

  const profile = b.profile.changedAt > a.profile.changedAt ? b.profile : a.profile;
  const reached = total(answered) >= profile.goal ? [today] : [];
  return {
    decks: [...decks.values()].filter((d) => !deleted.includes(d.id)).sort((x, y) => y.createdAt - x.createdAt || x.id.localeCompare(y.id)),
    deleted, profile, today, answered,
    streakDays: union(union(a.streakDays, b.streakDays), reached),
    readNotices: current.reduce<string[]>((all, s) => union(all, s.readNotices), []),
  };
}

export const total = (answered: Record<string, number>) => Object.values(answered).reduce((sum, n) => sum + n, 0);

export function shared(s: Shared): Shared {
  const { decks, deleted, profile, streakDays, today, answered, readNotices } = s;
  return { decks, deleted, profile, streakDays, today, answered, readNotices };
}

/** A basic shape check, so one bad request cannot damage the saved copy. */
export function isShared(v: unknown): v is Shared {
  const s = v as Shared;
  const strings = (list: unknown) => Array.isArray(list) && list.every((x) => typeof x === "string");
  return !!s && typeof s === "object" && strings(s.deleted) && strings(s.streakDays) && strings(s.readNotices)
    && /^\d{4}-\d\d-\d\d$/.test(s.today) && !!s.answered && Object.values(s.answered).every(Number.isFinite)
    && typeof s.profile?.name === "string" && Number.isFinite(s.profile.goal) && Number.isFinite(s.profile.changedAt)
    && Array.isArray(s.decks) && s.decks.every((d) => typeof d?.id === "string" && typeof d.name === "string" && Number.isFinite(d.createdAt)
      && Number.isFinite(d.progressAt) && Array.isArray(d.questions) && d.questions.length > 0
      && Array.isArray(d.sessions) && d.sessions.every((x) => typeof x?.id === "string" && typeof x.when === "string"));
}
