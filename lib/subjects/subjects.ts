import type { Deck } from "../decks/types.ts";

// A subject is just a name on its decks (ark, 2026-12-19). One with no decks left is gone by itself.
export const LONGEST_NAME = 40;

/** Every subject in use, in order. */
export const subjectsOf = (decks: Deck[]) => [...new Set(decks.flatMap((d) => d.subject || []))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
export const decksIn = (decks: Deck[], subject: string) => decks.filter((d) => (d.subject ?? "") === subject);

/** Cleans up a typed name. "anatomy" becomes the "Anatomy" that's already there, so there's never two of one subject. */
export function tidyName(typed: string, subjects: string[]) {
  const name = typed.trim().replace(/\s+/g, " ").slice(0, LONGEST_NAME).trim();
  return subjects.find((s) => s.toLowerCase() === name.toLowerCase()) ?? name;
}

/** Decks by subject. The ones without a subject come last, with an empty name. */
export function groupDecks(decks: Deck[]) {
  const groups = subjectsOf(decks).map((name) => ({ name, decks: decksIn(decks, name) }));
  const rest = decksIn(decks, "");
  return rest.length ? [...groups, { name: "", decks: rest }] : groups;
}
