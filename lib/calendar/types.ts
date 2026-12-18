export type EventKind = "study" | "exam" | "class" | "assignment" | "personal" | "other";
export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly" | "yearly";
export type CalendarView = "month" | "week" | "day" | "schedule";

export type CalendarEvent = {
  id: string; title: string; kind: EventKind; note: string;
  /** The first day, such as 2026-12-18. */
  day: string;
  /** The last day. Only an all-day event that doesn't repeat can be longer than one day. */
  endDay: string;
  /** Times such as 09:30, up to 24:00. Both are empty for an all-day event. */
  start: string; end: string;
  repeat: Repeat;
  /** The last day it can repeat on. Empty means it never stops. */
  until: string;
  /** Days taken out of a repeating event. */
  skipped: string[];
  /** The deck to study for it, if any. */
  deckId: string;
  /** Lets the newest edit win when devices sync. */
  changedAt: number;
};
