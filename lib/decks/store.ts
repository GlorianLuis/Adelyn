import { useSyncExternalStore } from "react";
import { eventsOn, timeText } from "../calendar/calendar";
import { dropLesson, keepLesson } from "../lesson/saved";
import type { Question } from "../quiz/types";
import { streakOf } from "../streak/streak";
import { subjectsOf, tidyName } from "../subjects/subjects";
import { merge, total } from "../sync/merge";
import { grade, isItemRight, type Exam } from "../exam/exam";
import { addToLog, type Log } from "./log";
import { planOf, studyLink, toStudy, untilText } from "./plan";
import { dueCards, nextReview, resumable } from "./review";
import type { Card, Deck, Progress, Review, Session, Settings, Shared, State } from "./types";
import { upgradeDeck } from "./upgrade";

export type { Card, Deck, FontSize, Settings, State } from "./types";

export const STORAGE_KEY = "adelyn";
const DECK_COLORS = ["#ffc21a", "#ff9d42", "#8cc46b", "#6bb8d6"];

/** A local calendar day such as 2026-12-16. */
export function dayKey(ago = 0) {
  const d = new Date();
  d.setDate(d.getDate() - ago);
  return d.toLocaleDateString("en-CA");
}

const empty = (): State => ({
  decks: [], deleted: [], profile: { name: "Adelyn", goal: 10, changedAt: 0 }, streakDays: [], today: dayKey(), answered: {}, readNotices: [], log: {}, milestones: {}, exams: [], events: [], removedEvents: [],
  settings: { sounds: true, haptics: true, dark: false, quiet: false, reminders: true, font: "default", calendar: "month", round: 0, folded: [] },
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
    const decks = (saved.decks ?? []).map(upgradeDeck);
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

export async function addDeck(name: string, found: Question[], text: string, subject = "") {
  const id = crypto.randomUUID(), now = Date.now();
  const lesson = !!text && await keepLesson(id, text);
  const questions = found.map((q) => ({ ...q, id: crypto.randomUUID(), changedAt: now }));
  if (subject) subject = tidyName(subject, subjectsOf(getState().decks));
  const saved = update((s) => ({ decks: [{
    id, name, nameAt: now, questions, removed: [], review: {}, sessions: [], createdAt: now, progressAt: 0, ...(lesson ? { lesson } : {}), ...(subject ? { subject, subjectAt: now } : {}), color: DECK_COLORS[s.decks.length % DECK_COLORS.length],
  }, ...s.decks] }));
  return { id, saved };
}
export function deleteDeck(id: string) {
  void dropLesson(id);
  return update((s) => ({ decks: s.decks.filter((d) => d.id !== id), deleted: [...s.deleted, id] }));
}

const changeDeck = (id: string, change: (d: Deck) => Partial<Deck>) =>
  update((s) => ({ decks: s.decks.map((d) => (d.id === id ? { ...d, ...change(d) } : d)) }));
export const renameDeck = (id: string, name: string) => changeDeck(id, () => ({ name, nameAt: Date.now() }));
/** Puts decks in a subject, or takes them out of one with an empty name. */
export const setSubject = (ids: string[], name: string) => update((s) => {
  const subject = tidyName(name, subjectsOf(s.decks.filter((d) => !ids.includes(d.id)))), subjectAt = Date.now();
  return { decks: s.decks.map((d) => (ids.includes(d.id) ? { ...d, subject, subjectAt } : d)) };
});
export const saveCard = (id: string, card: Card) =>
  changeDeck(id, (d) => ({ questions: d.questions.map((q) => (q.id === card.id ? { ...card, changedAt: Date.now() } : q)) }));
export const deleteCard = (id: string, cardId: string) =>
  changeDeck(id, (d) => ({ questions: d.questions.filter((q) => q.id !== cardId), removed: [...d.removed, cardId] }));

export type Run = Progress & { sessionId: string };
/** Device ids keep sessions apart. The time comes first so same-day sessions sort newest first. */
export const newSessionId = () => `${Date.now()}-${deviceId().slice(0, 8)}`;

/** Adds an answer to today's numbers. Marking one right afterward ("again") is not another answer. */
const countAnswer = (s: State, ok: boolean, again: boolean) => countAnswers(s, again ? 0 : 1, ok ? 1 : 0);
function countAnswers(s: State, n: number, right: number) {
  const me = deviceId();
  const answered = { ...s.answered, [me]: (s.answered[me] ?? 0) + n };
  const reached = total(answered) >= s.profile.goal && !s.streakDays.includes(s.today);
  const log: Log = addToLog(s.log, s.today, me, { n, right });
  return { answered, log, streakDays: reached ? [...s.streakDays, s.today] : s.streakDays };
}
export const addFocus = (seconds: number) => update((s) => ({ log: addToLog(s.log, s.today, deviceId(), { focus: Math.round(seconds) }) }));

/** Saves an answer from a quiz that mixes decks. "session" is this deck's own part of the score, and the mistakes list has none. */
export const recordPractice = (id: string, cardId: string, ok: boolean, before: Review | undefined, again = false, shaky = false, session?: Session) => update((s) => ({
  ...countAnswer(s, ok, again),
  decks: s.decks.map((d) => (d.id === id ? {
    ...d, review: { ...d.review, [cardId]: nextReview(before, ok, s.today, Date.now(), shaky) },
    ...(session ? { sessions: [session, ...d.sessions.filter((x) => x.id !== session.id)] } : {}),
  } : d)),
}));

/**
 * Saves the latest answer. The last answer also closes the session. "before" is
 * the question's review from before this answer, so marking a typed answer right
 * afterward ("again") replaces the first result and is not counted twice.
 */
export function recordAnswer(id: string, run: Run, before: Review | undefined, again = false, shaky = false) {
  const { ids, right, sessionId } = run;
  const cardId = ids[right.length - 1], ok = right[right.length - 1], at = Date.now();
  return update((s) => {
    return {
      ...countAnswer(s, ok, again),
      decks: s.decks.map((d) => {
        if (d.id !== id) return d;
        const review = { ...d.review, [cardId]: nextReview(before, ok, s.today, at, shaky) };
        if (right.length < ids.length) return { ...d, review, progress: { ids, right }, progressAt: at };
        const session = { id: sessionId, when: s.today, right: right.filter(Boolean).length, of: right.length };
        return { ...d, review, progress: undefined, progressAt: at, sessions: [session, ...d.sessions.filter((x) => x.id !== sessionId)] };
      }),
    };
  });
}

/**
 * Saves a finished mock exam: each question's review, each deck's part of the score, and
 * the result. Questions left empty keep their review, because running out of time isn't a
 * mistake. "fixed" is one answer marked right afterward, so only that one is counted again.
 */
export const recordExam = (exam: Exam, fixed?: string) => update((s) => {
  const { right, of, decks } = grade(exam), { seconds, before } = exam.done!, at = Date.now();
  const tried = exam.items.map((item, i) => ({ ...item, ok: isItemRight(exam, i), i })).filter(({ i, card }) => exam.given[i].trim() && (!fixed || card.id === fixed));
  const old = s.exams.find((e) => e.id === exam.id);
  const names = old?.decks ?? s.decks.filter((d) => decks.has(d.id)).map((d) => d.name), when = old?.when ?? s.today;
  return {
    ...countAnswers(s, fixed ? 0 : tried.length, tried.filter((t) => t.ok).length),
    exams: [...s.exams.filter((e) => e.id !== exam.id), { id: exam.id, when, right, of, seconds, decks: names }],
    decks: s.decks.map((d) => {
      const part = decks.get(d.id);
      if (!part) return d;
      const review = { ...d.review };
      for (const { deckId, card, ok } of tried) if (deckId === d.id) review[card.id] = nextReview(before[card.id], ok, s.today, at);
      return { ...d, review, sessions: [{ id: exam.id, when, ...part }, ...d.sessions.filter((x) => x.id !== exam.id)] };
    }),
  };
});

export const dueCount = (d: Deck) => dueCards(d, dayKey()).length;
/** The deck the Study button opens: an unfinished one, then one with questions due. */
export const studyNext = (s: State) => s.decks.find(resumable) ?? s.decks.find((d) => toStudy(s, d) > 0) ?? s.decks[0];

export const bestScore = (d: Deck) => Math.max(0, ...d.sessions.map((x) => x.right / x.of));

export const streakLength = (s: State) => streakOf(s.streakDays, s.today).n;
export const addMilestones = (ids: string[]) => update((s) => ({ milestones: { ...Object.fromEntries(ids.map((id) => [id, s.today])), ...s.milestones } }));

export const count = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
export function niceDay(day: string) {
  if (day === dayKey()) return "Today";
  if (day === dayKey(1)) return "Yesterday";
  if (day === dayKey(-1)) return "Tomorrow";
  return new Date(`${day}T12:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

export type Notice = { id: string; title: string; text: string; href: string };
export function notices(s: State): Notice[] {
  if (!s.settings.reminders) return [];
  const out: Notice[] = [];
  for (const [when, day] of [["Today", s.today], ["Tomorrow", dayKey(-1)]])
    for (const e of eventsOn(s.events, day)) out.push({ id: `event-${e.id}-${day}`, title: e.title, text: e.start ? `${when} at ${timeText(e.start)}.` : `${when}, all day.`, href: `#/calendar/${day}` });
  if (!s.decks.length) return out;
  const n = streakLength(s);
  const next = studyNext(s);
  if (s.streakDays.includes(s.today)) out.push({ id: "reached", title: "Daily goal reached", text: `Your streak is now ${count(n, "day")}.`, href: "#/" });
  else out.push({ id: "goal", title: n ? `Keep your ${n}-day streak` : "Start a streak", text: `Answer ${count(Math.max(1, s.profile.goal - answeredToday(s)), "more question")} today.`, href: studyLink(s, next) });
  if (streakOf(s.streakDays, s.today).frozen.includes(dayKey(1))) out.push({ id: "freeze", title: "A freeze saved your streak", text: "You missed yesterday, and it still counts.", href: "#/" });
  for (const d of s.decks) {
    const plan = planOf(s, d.id);
    if (plan) {
      if (plan.today) out.push({ id: `plan-${d.id}`, title: `${plan.event.title} is ${untilText(plan.day, s.today)}`, text: `${count(plan.today, "question")} to study today.`, href: studyLink(s, d) });
      continue;
    }
    const ready = d.questions.filter((c) => d.review[c.id]?.due <= s.today).length;
    if (ready) out.push({ id: `review-${d.id}`, title: `Review ${d.name}`, text: `${count(ready, "question")} ready to review.`, href: `#/study/${d.id}` });
  }
  return out;
}
