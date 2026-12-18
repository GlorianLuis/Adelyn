import type { Shared } from "../decks/types.ts";
import { upgradeDeck } from "../decks/upgrade.ts";
import { isShared, merge, shared } from "../sync/merge.ts";

/** Lesson texts by deck id. */
export type Lessons = Record<string, string>;
export const backupText = (s: Shared, lessons: Lessons = {}) => JSON.stringify({ app: "adelyn", savedAt: new Date().toISOString(), ...shared(s), lessons });

/** The lessons in a file that readBackup accepted. Older backups have none. */
export function readLessons(text: string): Lessons {
  const { lessons } = JSON.parse(text);
  return Object.fromEntries(Object.entries(lessons ?? {}).filter((l): l is [string, string] => typeof l[1] === "string"));
}

/** Other devices remember the old id as deleted, so a returning deck needs a new one. */
export function returningId(id: string, deleted: string[]) {
  while (deleted.includes(id)) id += "~";
  return id;
}

/** Reads a backup file. Null when it isn't one, or is damaged. */
export function readBackup(text: string): Shared | null {
  try {
    const file = JSON.parse(text);
    if (file?.app !== "adelyn" || !Array.isArray(file.decks)) return null;
    const data = { ...file, decks: file.decks.map(upgradeDeck) };
    return isShared(data) ? shared(data) : null;
  } catch { return null; }
}

/** Adds a backup to what is here. Nothing is replaced or lost, and decks and events deleted since then come back. */
export function restore(now: Shared, backup: Shared): Shared {
  const decks = backup.decks.map((d) => ({ ...d, id: returningId(d.id, now.deleted) }));
  const events = backup.events.map((e) => ({ ...e, id: returningId(e.id, now.removedEvents), deckId: e.deckId && returningId(e.deckId, now.deleted) }));
  return merge(now, { ...backup, decks, events, deleted: [], removedEvents: [], today: "0001-01-01", answered: {}, readNotices: [] });
}
