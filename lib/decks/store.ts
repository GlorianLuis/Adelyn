import { useSyncExternalStore } from "react";
import type { Question } from "../quiz/types";
import { merge, total } from "../sync/merge";
import type { Deck, Settings, Shared, State } from "./types";

export type { Deck, FontSize, Settings, State } from "./types";

export const STORAGE_KEY = "adelyn";
const DECK_COLORS = ["#ffc21a", "#ff9d42", "#8cc46b", "#6bb8d6"];

/** A local calendar day such as 2026-12-16. */
export function dayKey(ago = 0) {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return d.toLocaleDateString("en-CA");
}

const empty = (): State => ({
  decks: [], deleted: [], profile: { name: "Adelyn", goal: 10, changedAt: 0 }, streakDays: [], today: dayKey(), answered: {}, readNotices: [],
  settings: { sounds: true, music: false, haptics: true, dark: false, quiet: false, reminders: true, font: "default" },
});

let state: State | null = null;
const listeners = new Set<() => void>();
const localListeners = new Set<() => void>();

/** A random name for this browser, used only to count today's answers. */
function deviceId() {
  try {
    const id = localStorage.getItem("adelyn-device") ?? crypto.randomUUID();
    localStorage.setItem("adelyn-device", id);
    return id;
  } catch { return "device"; }
}

function load(): State {
  const base = empty();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (!saved) return base;
    // Data from before syncing existed is missing a few fields.
    const decks = (saved.decks ?? []).map((d: Deck, i: number) => ({
      ...d, createdAt: d.createdAt ?? -i, progressAt: d.progressAt ?? 0,
      sessions: d.sessions.map((x, n) => ({ ...x, id: x.id ?? `${d.id}-${d.sessions.length - n}` })),
    }));
    const { name, goal } = saved.settings ?? {};
    const profile = saved.profile ?? { name: name ?? base.profile.name, goal: goal ?? base.profile.goal, changedAt: name || goal ? 1 : 0 };
    const answered = saved.answered ?? (saved.answeredToday ? { [deviceId()]: saved.answeredToday } : {});
    return { ...base, ...saved, decks, profile, answered, settings: { ...base.settings, ...saved.settings } };
  } catch { /* Unreadable storage: start fresh. */ }
  return base;
}

export function getState(): State {
  state ??= load();
  if (state.today < dayKey()) state = { ...state, today: dayKey(), answered: {}, readNotices: [] };
  return state;
}

function commit(next: State) {
  state = next;
  let saved = true;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch { saved = false; }
  listeners.forEach((run) => run());
  return saved;
}

/** Returns false when the browser could not save, such as when storage is full. */
export function update(change: (s: State) => Partial<State>) {
  const saved = commit({ ...getState(), ...change(getState()) });
  localListeners.forEach((run) => run());
  return saved;
}

/** Joins in what another device saved. */
export const applyShared = (other: Shared) => commit({ ...getState(), ...merge(getState(), other) });
export const onLocalChange = (run: () => void) => { localListeners.add(run); return () => { localListeners.delete(run); }; };

function subscribe(run: () => void) {
  const other = (e: StorageEvent) => { if (e.key === STORAGE_KEY) { state = null; run(); } };
  listeners.add(run);
  addEventListener("storage", other);
  return () => { listeners.delete(run); removeEventListener("storage", other); };
}

/** Null while the page is still coming from the server. */
export const useStore = () => useSyncExternalStore<State | null>(subscribe, getState, () => null);

export const setSetting = (change: Partial<Settings>) => update((s) => ({ settings: { ...s.settings, ...change } }));

export const setProfile = (change: { name?: string; goal?: number }) => update((s) => ({ profile: { ...s.profile, ...change, changedAt: Date.now() } }));
export const answeredToday = (s: State) => total(s.answered);

export function addDeck(name: string, questions: Question[]) {
  const id = crypto.randomUUID();
  const saved = update((s) => ({ decks: [{ id, name, questions, sessions: [], createdAt: Date.now(), progressAt: 0, color: DECK_COLORS[s.decks.length % DECK_COLORS.length] }, ...s.decks] }));
  return { id, saved };
}
export const deleteDeck = (id: string) => update((s) => ({ decks: s.decks.filter((d) => d.id !== id), deleted: [...s.deleted, id] }));

/** Saves the answers so far. The last answer also closes the session. */
export function recordAnswers(id: string, answers: boolean[]) {
  return update((s) => {
    const me = deviceId();
    const answered = { ...s.answered, [me]: (s.answered[me] ?? 0) + 1 };
    const reached = total(answered) >= s.profile.goal && !s.streakDays.includes(s.today);
    return {
      answered,
      streakDays: reached ? [...s.streakDays, s.today] : s.streakDays,
      decks: s.decks.map((d) => {
        if (d.id !== id) return d;
        const progressAt = Date.now();
        if (answers.length < d.questions.length) return { ...d, progress: answers, progressAt };
        // The time comes first in the id so same-day sessions sort newest first.
        const session = { id: `${progressAt}-${me.slice(0, 8)}`, when: s.today, right: answers.filter(Boolean).length, of: answers.length };
        return { ...d, progress: undefined, progressAt, sessions: [session, ...d.sessions] };
      }),
    };
  });
}

export const bestScore = (d: Deck) => Math.max(0, ...d.sessions.map((x) => x.right / x.of));

export function streakLength(s: State) {
  let n = 0;
  for (let ago = s.streakDays.includes(dayKey()) ? 0 : 1; s.streakDays.includes(dayKey(ago)); ago++) n++;
  return n;
}

export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export function niceDay(day: string) {
  if (day === dayKey()) return "Today";
  if (day === dayKey(1)) return "Yesterday";
  return new Date(`${day}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

export type Notice = { id: string; title: string; text: string; href: string };
export function notices(s: State): Notice[] {
  if (!s.settings.reminders || !s.decks.length) return [];
  const out: Notice[] = [];
  const n = streakLength(s);
  const next = s.decks.find((d) => d.progress) ?? s.decks[0];
  if (s.streakDays.includes(s.today)) out.push({ id: "reached", title: "Daily goal reached", text: `Your streak is now ${count(n, "day")}.`, href: "#/" });
  else out.push({ id: "goal", title: n ? `Keep your ${n}-day streak` : "Start a streak", text: `Answer ${count(Math.max(1, s.profile.goal - answeredToday(s)), "more question")} today.`, href: `#/study/${next.id}` });
  const weak = s.decks.filter((d) => d.sessions.length && bestScore(d) < 1).sort((a, b) => bestScore(a) - bestScore(b))[0];
  if (weak) out.push({ id: `weak-${weak.id}`, title: `Review ${weak.name}`, text: `Your best score is ${Math.round(bestScore(weak) * 100)}%.`, href: `#/deck/${weak.id}` });
  return out;
}
