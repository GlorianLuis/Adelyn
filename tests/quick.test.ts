import test from "node:test";
import assert from "node:assert/strict";
import { nearestDay, searchEvents } from "../lib/calendar/search.ts";
import { readQuick } from "../lib/calendar/quick.ts";
import { eventsOn, onlyDay } from "../lib/calendar/calendar.ts";
import type { CalendarEvent } from "../lib/calendar/types.ts";

// December 18, 2026 is a Friday, and it's 1 PM.
const read = (text: string) => { const q = readQuick(text, "2026-12-18", 780); return [q.title, q.day, q.start, q.end, q.repeat, q.kind]; };
const _ = undefined;

test("reads a day and time out of a title", () => {
  for (const [text, want] of [
    ["Anatomy quiz Friday 3pm", ["Anatomy quiz", "2026-12-18", "15:00", "16:00", _, "exam"]],
    ["Anatomy quiz Friday 9am", ["Anatomy quiz", "2026-12-25", "09:00", "10:00", _, "exam"]],
    ["3:30 PM clinic visit tomorrow", ["clinic visit", "2026-12-19", "15:30", "16:30", _, _]],
    ["Lunch with Mia at noon on Monday", ["Lunch with Mia", "2026-12-21", "12:00", "13:00", _, _]],
    ["Ethics paper due Dec 22", ["Ethics paper due", "2026-12-22", _, _, _, "assignment"]],
    ["Final exam January 5th, 2027 at 8", ["Final exam", "2027-01-05", "08:00", "09:00", _, "exam"]],
    ["Final exam 5 Jan", ["Final exam", "2027-01-05", _, _, _, "exam"]],
    ["Group study next Tuesday 2-4pm", ["Group study", "2026-12-22", "14:00", "16:00", _, "study"]],
    ["Duty 11 to 1pm tomorrow", ["Duty", "2026-12-19", "11:00", "13:00", _, _]],
    ["Duty 11am to 1 tomorrow", ["Duty", "2026-12-19", "11:00", "13:00", _, _]],
    ["Night duty 8pm to 12am sat", ["Night duty", "2026-12-19", "20:00", "24:00", _, _]],
    ["Read chapter 5 tomorrow 4pm for 90 minutes", ["Read chapter 5", "2026-12-19", "16:00", "17:30", _, "study"]],
    ["Vaccine in 2 weeks", ["Vaccine", "2027-01-01", _, _, _, _]],
    ["Checkup 12/22", ["Checkup", "2026-12-22", _, _, _, _]],
  ] as const) assert.deepEqual(read(text), want, text);
});
test("reads repeats", () => {
  assert.deepEqual(read("Bioethics class every Monday 9am"), ["Bioethics class", "2026-12-21", "09:00", "10:00", "weekly", "class"]);
  assert.deepEqual(read("Duty weekdays"), ["Duty", _, _, _, "weekdays", _]);
  assert.deepEqual(read("Vitamins every day at 7"), ["Vitamins", _, "19:00", "20:00", "daily", _]);
  assert.deepEqual(read("Lab Mon to Fri 10am"), ["Lab", _, "10:00", "11:00", "weekdays", "class"]);
});
test("leaves normal titles whole", () => {
  for (const text of ["Chapters 3-5", "Sun exposure lab", "Give 1/2 tablet to patient", "Weekly report outline", "Unit 4 review", "Maybe call Mom", "Room 12", "B12 levels", "March of Dimes talk", "Anatomy ", "Feb 30"])
    assert.equal(read(text)[0], text.trim(), text);
});
test("ignores impossible times", () => assert.deepEqual(read("Shift 25pm").slice(0, 3), ["Shift 25pm", _, _]));
test("has no title when only a day was typed", () => assert.deepEqual(read("Friday 3pm").slice(0, 2), ["", "2026-12-18"]));

const event = (more: Partial<CalendarEvent> = {}): CalendarEvent => ({ id: "e", title: "Ethics class", kind: "class", note: "", day: "2026-12-01", endDay: "2026-12-01",
  start: "09:00", end: "10:00", repeat: "none", until: "", skipped: [], deckId: "", changedAt: 1, ...more });

test("one day of a repeating event can become its own", () => {
  const series = event({ repeat: "weekdays", until: "2027-01-01" }), one = { ...onlyDay(series, "2026-12-21", "one"), start: "13:00", end: "14:00" };
  const all = [{ ...series, skipped: ["2026-12-21"] }, one];
  assert.deepEqual(["2026-12-18", "2026-12-21", "2026-12-22"].map((d) => eventsOn(all, d).map((e) => [e.id, e.start])), [[["e", "09:00"]], [["one", "13:00"]], [["e", "09:00"]]]);
});
test("finds the day to open", () => {
  const near = (more: Partial<CalendarEvent>) => nearestDay(event(more), "2026-12-18");
  assert.deepEqual([near({}), near({ repeat: "weekly" }), near({ repeat: "weekly", until: "2026-12-10" }), near({ endDay: "2026-12-30" }), near({ repeat: "yearly", day: "2024-02-29" }), near({ repeat: "daily", until: "2026-12-01", skipped: ["2026-12-01"] })],
    ["2026-12-01", "2026-12-22", "2026-12-08", "2026-12-18", "2027-02-28", undefined]);
});
test("searches title, notes and type, coming events first", () => {
  const all = [event({ id: "past", title: "Quiz" }), event({ id: "later", title: "Quiz", day: "2026-12-30" }), event({ id: "soon", title: "Café study", note: "bring QUIZ cards", day: "2026-12-20", endDay: "2026-12-20" }), event({ id: "older", title: "Quiz", day: "2026-11-01" })];
  const ids = (q: string) => searchEvents(all, q, "2026-12-18").map((r) => r.event.id);
  assert.deepEqual([ids("quiz"), ids("cafe cards"), ids("class quiz soon"), ids("  ")], [["soon", "later", "past", "older"], ["soon"], [], []]);
});
