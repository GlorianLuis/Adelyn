import test from "node:test";
import assert from "node:assert/strict";
import { backupText, readBackup, restore } from "../lib/backup/backup.ts";
import { eventsOn, isEvent, monthDays, moved, occursOn, otherMonth, reviewsOn, sideBySide, timeText } from "../lib/calendar/calendar.ts";
import type { CalendarEvent } from "../lib/calendar/types.ts";
import type { Deck, Shared } from "../lib/decks/types.ts";
import { isShared, merge } from "../lib/sync/merge.ts";

const event = (more: Partial<CalendarEvent> = {}): CalendarEvent => ({ id: "e", title: "Exam", kind: "exam", note: "", day: "2026-12-18", endDay: "2026-12-18",
  start: "", end: "", repeat: "none", until: "", skipped: [], deckId: "", changedAt: 1, ...more });
const at = (id: string, start: string, end: string) => event({ id, start, end });
const side = (more: Partial<Shared> = {}): Shared => ({ decks: [], deleted: [], profile: { name: "Adelyn", goal: 10, changedAt: 0 },
  streakDays: [], today: "2026-12-18", answered: {}, readNotices: [], events: [], removedEvents: [], ...more });
const hits = (e: CalendarEvent, list: string[]) => list.filter((d) => occursOn(e, d));

test("an event can last several days", () =>
  assert.deepEqual(hits(event({ endDay: "2026-12-20" }), ["2026-12-17", "2026-12-18", "2026-12-20", "2026-12-21"]), ["2026-12-18", "2026-12-20"]));
test("repeats by week and stops on its last day", () =>
  assert.deepEqual(hits(event({ repeat: "weekly", until: "2027-01-01" }), ["2026-12-11", "2026-12-25", "2026-12-26", "2027-01-01", "2027-01-08"]), ["2026-12-25", "2027-01-01"]));
test("weekdays leave out the weekend, and a skipped day stays out", () =>
  assert.deepEqual(hits(event({ repeat: "weekdays", skipped: ["2026-12-21"] }), ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"]), ["2026-12-18", "2026-12-22"]));
test("the 31st falls on the last day of shorter months", () =>
  assert.deepEqual(hits(event({ day: "2026-12-31", repeat: "monthly" }), ["2027-01-31", "2027-02-27", "2027-02-28", "2027-04-30"]), ["2027-01-31", "2027-02-28", "2027-04-30"]));
test("February 29 repeats yearly on the 28th", () =>
  assert.deepEqual(hits(event({ day: "2028-02-29", repeat: "yearly" }), ["2029-02-28", "2029-03-01", "2032-02-28", "2032-02-29"]), ["2029-02-28", "2032-02-29"]));

test("a month shows only the weeks it needs, from Sunday", () => {
  for (const [month, n, first] of [["2026-12-18", 35, "2026-11-29"], ["2026-02-10", 28, "2026-02-01"], ["2026-08-01", 42, "2026-07-26"]] as const) {
    const all = monthDays(month);
    assert.deepEqual([all.length, all[0]], [n, first]);
  }
  assert.deepEqual([otherMonth("2026-12-31", 1), otherMonth("2026-01-31", -1)], ["2027-01-01", "2025-12-01"]);
});
test("all-day events come first, then by time", () =>
  assert.deepEqual(eventsOn([at("late", "15:00", "16:00"), at("early", "09:00", "10:00"), event({ id: "all" })], "2026-12-18").map((e) => e.id), ["all", "early", "late"]));
test("writes times plainly", () => assert.deepEqual(["00:00", "09:30", "12:00", "15:00", "24:00"].map(timeText), ["12 AM", "9:30 AM", "12 PM", "3 PM", "12 AM"]));
test("overlapping events share the width, and others keep all of it", () => {
  const placed = sideBySide([at("a", "09:00", "11:00"), at("b", "09:30", "10:00"), at("c", "10:00", "11:00"), at("d", "11:00", "12:00")]);
  assert.deepEqual(placed.map((p) => [p.event.id, p.column, p.of]), [["a", 0, 2], ["b", 1, 2], ["c", 1, 2], ["d", 0, 1]]);
});
test("moving keeps the length and stays inside the day", () => {
  const m = moved(at("a", "09:00", "10:30"), 3, 23 * 60 + 30);
  assert.deepEqual([m.day, m.endDay, m.start, m.end], ["2026-12-21", "2026-12-21", "22:30", "24:00"]);
});
test("late reviews count toward today", () => {
  const review = { 1: { box: 1, due: "2026-12-10", at: 1 }, 2: { box: 1, due: "2026-12-18", at: 1 }, 3: { box: 1, due: "2026-12-20", at: 1 } };
  const deck = { id: "d", questions: ["1", "2", "3", "4"].map((id) => ({ id })), review } as unknown as Deck;
  const n = (day: string) => reviewsOn([deck], day, "2026-12-18").map((r) => r.n);
  assert.deepEqual([n("2026-12-10"), n("2026-12-18"), n("2026-12-20")], [[], [2], [1]]);
});

test("syncing keeps the newest edit, and deleted events stay deleted", () => {
  const a = side({ events: [event({ title: "Old" }), event({ id: "gone" })] }), b = side({ events: [event({ title: "New", changedAt: 5 })], removedEvents: ["gone"] });
  for (const m of [merge(a, b), merge(b, a)]) assert.deepEqual(m.events.map((e) => e.title), ["New"]);
});
test("still reads data from before the calendar", () => {
  const { events, removedEvents, ...old } = side();
  assert.ok(isShared(old));
  assert.deepEqual(merge(old as Shared, side({ events: [event()] })).events.length, 1);
  assert.deepEqual(readBackup(JSON.stringify({ app: "adelyn", ...old }))?.events, []);
});
test("rejects damaged events", () => {
  assert.ok(isEvent(event()) && isEvent(at("a", "09:00", "24:00")));
  for (const bad of [null, {}, event({ day: "soon" }), at("a", "10:00", "09:00"), at("a", "10:00", "")]) assert.ok(!isEvent(bad));
});
test("a backup brings back a deleted event", () => {
  const backup = readBackup(backupText(side({ events: [event()] })))!;
  assert.deepEqual(restore(side({ removedEvents: ["e"] }), backup).events.map((e) => e.title), ["Exam"]);
});
