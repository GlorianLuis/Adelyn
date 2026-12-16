import type { Shared } from "../decks/types.ts";
import { upgradeDeck } from "../decks/upgrade.ts";
import { isShared, merge, shared } from "../sync/merge.ts";

export const backupText = (s: Shared) => JSON.stringify({ app: "adelyn", savedAt: new Date().toISOString(), ...shared(s) });

/** Reads a backup file. Null when it isn't one, or is damaged. */
export function readBackup(text: string): Shared | null {
  try {
    const file = JSON.parse(text);
    if (file?.app !== "adelyn" || !Array.isArray(file.decks)) return null;
    const data = { ...file, decks: file.decks.map(upgradeDeck) };
    return isShared(data) ? shared(data) : null;
  } catch { return null; }
}

/** Adds a backup to what is here. Nothing is replaced or lost, and decks deleted since then come back. */
export function restore(now: Shared, backup: Shared): Shared {
  const decks = backup.decks.map((d) => {
    let id = d.id;
    // Other devices remember the old id as deleted, so a returning deck needs a new one.
    while (now.deleted.includes(id)) id += "~";
    return { ...d, id };
  });
  return merge(now, { ...backup, decks, deleted: [], today: "0001-01-01", answered: {}, readNotices: [] });
}
