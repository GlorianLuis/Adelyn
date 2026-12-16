import type { Card, Deck, Session } from "./types.ts";

type Old = Partial<Omit<Deck, "progress" | "questions" | "sessions">> & { id: string; questions: Partial<Card>[]; sessions: Partial<Session>[]; progress?: Deck["progress"] | boolean[] };

/** Fills in what decks saved by earlier versions are missing. Safe to run on current decks. */
export function upgradeDeck(old: Old, i: number): Deck {
  const questions = old.questions.map((q, n) => ({ ...q, id: q.id ?? `${old.id}-q${n}`, changedAt: q.changedAt ?? 0 })) as Card[];
  return {
    ...old, questions, nameAt: old.nameAt ?? 0, removed: old.removed ?? [], review: old.review ?? {},
    createdAt: old.createdAt ?? -i, progressAt: old.progressAt ?? 0,
    sessions: old.sessions.map((s, n) => ({ ...s, id: s.id ?? `${old.id}-${old.sessions.length - n}` })),
    progress: Array.isArray(old.progress) ? { ids: questions.map((q) => q.id), right: old.progress } : old.progress,
  } as Deck;
}
