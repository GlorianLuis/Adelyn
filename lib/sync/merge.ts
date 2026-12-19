import { isEvent } from "../calendar/calendar.ts";
import type { CalendarEvent } from "../calendar/types.ts";
import { isLog, joinLogs } from "../decks/log.ts";
import { isResult, type ExamResult } from "../exam/exam.ts";
import { joinMilestones } from "../progress/milestones.ts";
import type { Card, Deck, Review, Session, Shared } from "../decks/types.ts";

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();

/** Joins two lists by id. "pick" chooses when both sides have the same one. */
function joinById<T extends { id: string }>(a: T[], b: T[], pick: (x: T, y: T) => T) {
  const all = new Map(a.map((x) => [x.id, x]));
  for (const y of b) { const x = all.get(y.id); all.set(y.id, x ? pick(x, y) : y); }
  return [...all.values()];
}

function joinReviews(a: Deck["review"], b: Deck["review"]) {
  const all = { ...a };
  const order = (r: Review) => `${String(r.at).padStart(16, "0")} ${r.due} ${r.box}`;
  for (const [id, r] of Object.entries(b)) if (!all[id] || order(r) > order(all[id])) all[id] = r;
  return all;
}

function mergeDeck(a: Deck, b: Deck): Deck {
  const newer = b.progressAt > a.progressAt || (b.progressAt === a.progressAt && (b.progress?.right.length ?? 0) > (a.progress?.right.length ?? 0)) ? b : a;
  const named = b.nameAt > a.nameAt ? b : a;
  const removed = union(a.removed, b.removed);
  const order = (d: Deck) => `${String(d.subjectAt ?? 0).padStart(16, "0")} ${d.subject ?? ""}`;
  const { subject, subjectAt } = order(b) > order(a) ? b : a;
  return {
    ...a, name: named.name, nameAt: named.nameAt, removed,
    questions: joinById<Card>(a.questions, b.questions, (x, y) => (y.changedAt > x.changedAt ? y : x)).filter((q) => !removed.includes(q.id)),
    review: joinReviews(a.review, b.review),
    // A session grows while a mixed quiz goes on, and an answer can be marked right afterward.
    sessions: joinById<Session>(a.sessions, b.sessions, (x, y) => (y.of > x.of || (y.of === x.of && y.right > x.right) ? y : x))
      .sort((x, y) => y.when.localeCompare(x.when) || y.id.localeCompare(x.id)),
    progress: newer.progress, progressAt: newer.progressAt,
    ...(subjectAt ? { subject, subjectAt } : {}),
    ...(a.lesson || b.lesson ? { lesson: true } : {}),
  };
}

/**
 * Joins two devices' data without losing either side. Merging in any order, or
 * more than once, gives the same result, so a repeated or late sync is harmless.
 */
export function merge(a: Shared, b: Shared): Shared {
  const deleted = union(a.deleted, b.deleted);
  const decks = joinById(a.decks, b.decks, mergeDeck);

  const today = a.today > b.today ? a.today : b.today;
  const current = [a, b].filter((s) => s.today === today);
  const answered: Record<string, number> = {};
  for (const s of current) for (const [device, n] of Object.entries(s.answered)) answered[device] = Math.max(answered[device] ?? 0, n);

  // Data saved before the calendar existed has no events.
  const removedEvents = union(a.removedEvents ?? [], b.removedEvents ?? []);
  const events = joinById<CalendarEvent>(a.events ?? [], b.events ?? [], (x, y) => (y.changedAt > x.changedAt ? y : x))
    .filter((e) => !removedEvents.includes(e.id)).sort((x, y) => x.id.localeCompare(y.id));

  const profile = b.profile.changedAt > a.profile.changedAt ? b.profile : a.profile;
  const reached = total(answered) >= profile.goal ? [today] : [];
  return {
    decks: decks.filter((d) => !deleted.includes(d.id)).sort((x, y) => y.createdAt - x.createdAt || x.id.localeCompare(y.id)),
    deleted, profile, today, answered,
    streakDays: union(union(a.streakDays, b.streakDays), reached),
    readNotices: current.reduce<string[]>((all, s) => union(all, s.readNotices), []),
    log: joinLogs(a.log ?? {}, b.log ?? {}), milestones: joinMilestones(a.milestones ?? {}, b.milestones ?? {}),
    exams: joinById<ExamResult>(a.exams ?? [], b.exams ?? [], (x, y) => (y.right > x.right ? y : x)).sort((x, y) => x.id.localeCompare(y.id)), events, removedEvents,
  };
}

export const total = (answered: Record<string, number>) => Object.values(answered).reduce((sum, n) => sum + n, 0);

export function shared(s: Shared): Shared {
  const { decks, deleted, profile, streakDays, today, answered, readNotices, log = {}, milestones = {}, exams = [], events = [], removedEvents = [] } = s;
  return { decks, deleted, profile, streakDays, today, answered, readNotices, log, milestones, exams, events, removedEvents };
}

/** A shape check, so one bad request or file cannot damage the saved copy. */
export function isShared(v: unknown): v is Shared {
  const s = v as Shared;
  const text = (x: unknown) => typeof x === "string";
  const texts = (list: unknown) => Array.isArray(list) && list.every(text);
  const isCard = (q: Card) => !!q && [q.id, q.question, q.answer, q.quote].every(text) && texts(q.accepted) && texts(q.wrong)
    && (q.kind === "typed" || q.kind === "choice") && Number.isFinite(q.changedAt);
  const isDeck = (d: Deck) => !!d && [d.id, d.name, d.color].every(text) && [d.nameAt, d.createdAt, d.progressAt].every(Number.isFinite)
    && (d.subject === undefined || text(d.subject)) && (d.subjectAt === undefined || Number.isFinite(d.subjectAt))
    && Array.isArray(d.questions) && d.questions.every(isCard) && texts(d.removed)
    && !!d.review && Object.values(d.review).every((r) => Number.isFinite(r?.box) && text(r.due) && Number.isFinite(r.at))
    && Array.isArray(d.sessions) && d.sessions.every((x) => text(x?.id) && text(x.when) && Number.isFinite(x.right) && Number.isFinite(x.of))
    && (!d.progress || (texts(d.progress.ids) && Array.isArray(d.progress.right)));
  return !!s && typeof s === "object" && texts(s.deleted) && texts(s.streakDays) && texts(s.readNotices)
    && /^\d{4}-\d\d-\d\d$/.test(s.today) && !!s.answered && Object.values(s.answered).every(Number.isFinite)
    && text(s.profile?.name) && Number.isFinite(s.profile.goal) && Number.isFinite(s.profile.changedAt)
    && Array.isArray(s.decks) && s.decks.every(isDeck)
    && (s.log === undefined || isLog(s.log))
    && (s.milestones === undefined || (!!s.milestones && texts(Object.values(s.milestones))))
    && (s.exams === undefined || (Array.isArray(s.exams) && s.exams.every(isResult)))
    && (s.events === undefined || (Array.isArray(s.events) && s.events.every(isEvent))) && (s.removedEvents === undefined || texts(s.removedEvents));
}
