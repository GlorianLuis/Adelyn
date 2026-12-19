import { useSyncExternalStore } from "react";
import { getState, newSessionId, recordExam, saveCard } from "../decks/store";
import type { Deck, Review } from "../decks/types";
import { isExam, newExam, pickExam, type Exam } from "./exam";

// The exam being taken stays on this device. Only its result is shared.
const KEY = "adelyn-exam";
const listeners = new Set<() => void>();
let exam: Exam | null | undefined;

function read(): Exam | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return isExam(saved) ? saved : null;
  } catch { return null; }
}
const get = () => (exam === undefined ? (exam = read()) : exam);
function set(next: Exam | null) {
  exam = next;
  try { if (next) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* It still works until the page closes. */ }
  listeners.forEach((run) => run());
}
function subscribe(run: () => void) {
  const other = (e: StorageEvent) => { if (e.key === KEY) { exam = undefined; run(); } };
  listeners.add(run);
  addEventListener("storage", other);
  return () => { listeners.delete(run); removeEventListener("storage", other); };
}
export const useExam = () => useSyncExternalStore(subscribe, get, () => null);

export const startExam = (decks: Deck[], size: number, secondsEach: number) => set(newExam(newSessionId(), pickExam(decks, size), secondsEach, Date.now()));
export const closeExam = () => set(null);
const change = (more: Partial<Exam>) => { const now = get(); if (now && !now.done) set({ ...now, ...more }); };
export const goTo = (at: number) => change({ at });
export const answerAt = (i: number, text: string) => change({ given: get()!.given.map((g, n) => (n === i ? text : g)) });

/** Grades it and saves the result. Safe to call twice, also from two tabs. */
export function finishExam() {
  const saved = read(), now = get();
  if (saved?.id === now?.id && saved?.done) return set(saved);
  if (!now || now.done) return;
  const { decks } = getState(), before: Record<string, Review> = {};
  for (const { deckId, card } of now.items) { const review = decks.find((d) => d.id === deckId)?.review[card.id]; if (review) before[card.id] = review; }
  const until = now.end ? Math.min(Date.now(), now.end) : Date.now();
  const done = { ...now, done: { seconds: Math.max(1, Math.round((until - now.startedAt) / 1000)), before, fixed: [] } };
  set(done);
  recordExam(done);
}

/** Counts a typed answer as right after all, now and in later quizzes. */
export function markRight(i: number) {
  const now = get();
  if (!now?.done) return;
  const { deckId, card } = now.items[i];
  const next = { ...now, done: { ...now.done, fixed: [...now.done.fixed, card.id] } };
  set(next);
  recordExam(next, card.id);
  const latest = getState().decks.find((d) => d.id === deckId)?.questions.find((c) => c.id === card.id);
  if (latest) saveCard(deckId, { ...latest, accepted: [...latest.accepted, now.given[i]] });
}
