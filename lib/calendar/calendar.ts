import { addDays } from "../decks/review.ts";
import type { Deck } from "../decks/types.ts";
import type { CalendarEvent, EventKind, Repeat } from "./types.ts";

export const KINDS: { value: EventKind; label: string }[] = [
  { value: "study", label: "Study" }, { value: "exam", label: "Exam" }, { value: "class", label: "Class" },
  { value: "assignment", label: "Assignment" }, { value: "personal", label: "Personal" }, { value: "other", label: "Other" },
];
export const REPEATS: { value: Repeat; label: string }[] = [
  { value: "none", label: "Doesn’t repeat" }, { value: "daily", label: "Every day" }, { value: "weekdays", label: "Monday to Friday" },
  { value: "weekly", label: "Every week" }, { value: "monthly", label: "Every month" }, { value: "yearly", label: "Every year" },
];

const noon = (day: string) => new Date(`${day}T12:00`);
export const weekday = (day: string) => noon(day).getDay();
export const daysBetween = (from: string, to: string) => Math.round((noon(to).getTime() - noon(from).getTime()) / 86_400_000);
export const firstOfMonth = (day: string) => `${day.slice(0, 8)}01`;
export const lastOfMonth = (day: string) => addDays(firstOfMonth(addDays(firstOfMonth(day), 31)), -1);
export const weekStart = (day: string) => addDays(day, -weekday(day));
export const days = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));
/** Only the weeks a month needs: four, five or six of them, from Sunday. */
export function monthDays(day: string) {
  const from = weekStart(firstOfMonth(day));
  return days(from, Math.ceil((daysBetween(from, lastOfMonth(day)) + 1) / 7) * 7);
}
/** The first day of another month. */
export function otherMonth(day: string, step: 1 | -1) {
  return step > 0 ? addDays(lastOfMonth(day), 1) : firstOfMonth(addDays(firstOfMonth(day), -1));
}

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export function timeText(time: string) {
  const h = Number(time.slice(0, 2)) % 24, m = time.slice(3);
  return `${h % 12 || 12}${m === "00" ? "" : `:${m}`} ${h < 12 ? "AM" : "PM"}`;
}
export const dayText = (day: string, options: Intl.DateTimeFormatOptions) => noon(day).toLocaleDateString("en-US", options);

/** The 31st becomes the last day in a shorter month, so a monthly event is never missed. */
const sameDate = (e: CalendarEvent, day: string) => {
  const last = lastOfMonth(day).slice(8), date = e.day.slice(8);
  return day.slice(8) === (date > last ? last : date);
};
export function occursOn(e: CalendarEvent, day: string) {
  if (day < e.day || e.skipped.includes(day)) return false;
  if (e.repeat === "none") return day <= e.endDay;
  if (e.until && day > e.until) return false;
  switch (e.repeat) {
    case "daily": return true;
    case "weekdays": return weekday(day) % 6 !== 0;
    case "weekly": return weekday(day) === weekday(e.day);
    case "monthly": return sameDate(e, day);
    case "yearly": return day.slice(5, 7) === e.day.slice(5, 7) && sameDate(e, day);
    default: return false;
  }
}

/** A day's events: all-day ones first, then by time. */
export const eventsOn = (events: CalendarEvent[], day: string) => events.filter((e) => occursOn(e, day))
  .sort((a, b) => a.start.localeCompare(b.start) || b.end.localeCompare(a.end) || a.title.localeCompare(b.title));

/** Questions that come back for review on a day. Late ones count toward today. */
export const reviewsOn = (decks: Deck[], day: string, today: string) => (day < today ? [] : decks.map((deck) => ({
  deck, n: deck.questions.filter((q) => { const due = deck.review[q.id]?.due; return !!due && (day === today ? due <= day : due === day); }).length,
})).filter(({ n }) => n > 0));

/** Puts events that overlap side by side. "of" is how many columns share the width. */
export function sideBySide(events: CalendarEvent[]) {
  const out: { event: CalendarEvent; column: number; of: number }[] = [];
  let group: typeof out = [], ends: number[] = [];
  const close = () => { for (const p of group) p.of = ends.length; out.push(...group); group = []; ends = []; };
  for (const event of events) {
    const start = minutes(event.start);
    if (ends.every((end) => end <= start)) close();
    let column = ends.findIndex((end) => end <= start);
    if (column < 0) column = ends.length;
    // A very short event is drawn 30 minutes tall, so it takes that much room.
    ends[column] = Math.max(minutes(event.end), start + 30);
    group.push({ event, column, of: 1 });
  }
  close();
  return out;
}

/** Moves an event by whole days and, when it has a time, to a new start. It stays as long as it was. */
export function moved(e: CalendarEvent, shift: number, start?: number): CalendarEvent {
  const next = { ...e, day: addDays(e.day, shift), endDay: addDays(e.endDay, shift) };
  if (start === undefined || !e.start) return next;
  const length = minutes(e.end) - minutes(e.start), from = Math.max(0, Math.min(start, 1440 - length));
  return { ...next, start: clock(from), end: clock(from + length) };
}

/** One day of a repeating event, as an event of its own. */
export const onlyDay = (series: CalendarEvent, day: string, id: string): CalendarEvent => ({ ...series, id, day, endDay: day, repeat: "none", until: "", skipped: [] });

/** A shape check for synced data and backup files. */
export function isEvent(v: unknown): v is CalendarEvent {
  const e = v as CalendarEvent;
  const text = (x: unknown) => typeof x === "string";
  const day = (x: unknown) => text(x) && /^\d{4}-\d\d-\d\d$/.test(x as string);
  const time = (x: unknown) => text(x) && /^\d\d:\d\d$/.test(x as string);
  return !!e && [e.id, e.title, e.kind, e.note, e.repeat, e.deckId].every(text) && day(e.day) && day(e.endDay) && (e.until === "" || day(e.until))
    && ((e.start === "" && e.end === "") || (time(e.start) && time(e.end) && e.end > e.start))
    && Array.isArray(e.skipped) && e.skipped.every(day) && Number.isFinite(e.changedAt);
}
