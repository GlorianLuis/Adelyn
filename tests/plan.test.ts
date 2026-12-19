import test from "node:test";
import assert from "node:assert/strict";
import type { CalendarEvent } from "../lib/calendar/types.ts";
import { addToLog, dayTotal, durationText, isLog, joinLogs } from "../lib/decks/log.ts";
import { comingExams, makePlan, planCards, planOf, studyLink, untilText, workOn } from "../lib/decks/plan.ts";
import { addDays, mistakes, nextReview, timesLeft } from "../lib/decks/review.ts";
import type { Deck, Review } from "../lib/decks/types.ts";
import { deckStats, lastDays, rankDecks, scores } from "../lib/progress/stats.ts";
import { explainInside, isMissed, partAround } from "../lib/quiz/explain.ts";

const today = "2026-12-19";
const deck = (n: number, review: Deck["review"] = {}, more: Partial<Deck> = {}): Deck => ({ id: "d", name: "Anatomy", color: "#fff", nameAt: 0, removed: [], createdAt: 1, progressAt: 0, sessions: [], review,
  questions: Array.from({ length: n }, (_, i) => ({ id: String(i), changedAt: 0, kind: "typed" as const, question: `q${i}`, answer: "a", accepted: [], wrong: [], quote: "q a" })), ...more });
const exam = (day: string, more: Partial<CalendarEvent> = {}): CalendarEvent => ({ id: "e", title: "Midterm", kind: "exam", note: "", day, endDay: day, start: "", end: "", repeat: "none", until: "", skipped: [], deckId: "d", changedAt: 1, ...more });
const at = (day: string) => ({ event: exam(day), day });

test("a missed question needs two right answers to leave the list", () => {
  let r: Review | undefined = nextReview(undefined, false, today, 1);
  const left = [timesLeft(r)];
  for (let i = 0; i < 3; i++) { r = nextReview(r, true, today, 2 + i); left.push(timesLeft(r)); }
  assert.deepEqual(left, [2, 1, 0, 0]);
  assert.equal(timesLeft(nextReview(r, false, today, 9)), 2);
  assert.deepEqual([r!.box, r!.due, r!.since], [1, "2026-12-20", today]);
});
test("finds mistakes from before the list existed", () =>
  assert.deepEqual(mistakes(deck(3, { 0: { box: 0, due: today, at: 1 }, 1: { box: 1, due: today, at: 1 } })).map((c) => c.id), ["0"]));

test("spreads new questions over the days and keeps the last one for review", () => {
  const plan = makePlan(deck(40), at(addDays(today, 5)), today);
  assert.deepEqual([plan.fresh, plan.today, plan.perDay.size], [10, 10, 5]);
  // Ten new ones a day, and each comes back the day after and three days later.
  assert.deepEqual([...plan.perDay.values()], [10, 20, 20, 20, 20]);
});
test("today's share shrinks as it's done, and a missed day makes the rest bigger", () => {
  const done = (n: number, since: string) => Object.fromEntries(Array.from({ length: n }, (_, i) => [i, { box: 1, due: addDays(since, 1), at: 1, since }]));
  assert.equal(makePlan(deck(40, done(4, today)), at(addDays(today, 5)), today).today, 6);
  assert.equal(makePlan(deck(40, done(10, today)), at(addDays(today, 5)), today).today, 0);
  assert.equal(makePlan(deck(40), at(addDays(today, 4)), today).fresh, 14);
});
test("the day before and the day itself cover everything left", () => {
  assert.equal(makePlan(deck(40), at(addDays(today, 1)), today).today, 40);
  assert.equal(makePlan(deck(40), at(today), today).today, 40);
  assert.equal(makePlan(deck(0), at(addDays(today, 3)), today).today, 0);
});
test("today's cards are the plan's count: reviews first, then new ones in order", () => {
  const d = deck(20, { 5: { box: 1, due: today, at: 1 }, 7: { box: 0, due: "2026-12-18", at: 1 }, 9: { box: 2, due: "2026-12-30", at: 1 } });
  const plan = makePlan(d, at(addDays(today, 4)), today), cards = planCards(d, plan, today);
  assert.equal(cards.length, plan.today);
  assert.deepEqual(cards.slice(0, 4).map((c) => c.id), ["7", "5", "0", "1"]);
});
test("uses the soonest exam, and skips past ones and other kinds", () => {
  const events = [exam("2026-12-30", { id: "late" }), exam("2026-12-25", { id: "soon" }), exam("2026-12-01", { id: "past" }), exam("2026-12-20", { id: "class", kind: "class" })];
  assert.deepEqual(comingExams({ events, today }).map((e) => e.event.id), ["soon", "late"]);
  assert.equal(planOf({ decks: [deck(5)], events, today }, "d")!.event.id, "soon");
});
test("a day's work is the plan before the exam and real reviews after it", () => {
  const review = { 0: { box: 3, due: "2027-01-05", at: 1 }, 1: { box: 1, due: "2026-12-10", at: 1 } };
  const data = { decks: [deck(2, review)], events: [exam("2026-12-22")], today };
  assert.deepEqual(["2026-12-10", today, "2027-01-05"].map((d) => workOn(data, d).map((w) => [w.n, !!w.exam])), [[], [[1, true]], [[1, false]]]);
  const none = { ...data, events: [] };
  assert.deepEqual([workOn(none, today)[0].n, studyLink(none, none.decks[0]), studyLink(data, data.decks[0])], [1, "#/study/d", "#/study/d/plan"]);
});
test("says how far an exam is", () => assert.deepEqual([today, "2026-12-20", "2026-12-24"].map((d) => untilText(d, today)), ["today", "tomorrow", "in 5 days"]));

test("logs join across devices without counting twice", () => {
  const a = addToLog(addToLog({}, today, "pc", { n: 1, right: 1 }), today, "pc", { n: 1, focus: 1500 }), b = addToLog({}, today, "phone", { n: 3, right: 2 });
  for (const m of [joinLogs(a, b), joinLogs(b, a), joinLogs(joinLogs(a, b), a)]) assert.deepEqual(dayTotal(m, today), { n: 5, right: 3, focus: 1500 });
  assert.deepEqual([isLog(a), isLog({}), isLog({ soon: {} }), isLog({ [today]: { pc: { n: "1" } } })], [true, true, false, false]);
  assert.deepEqual([59, 2700, 3600, 7500].map(durationText), ["0 min", "45 min", "1 h", "2 h 5 min"]);
});

test("sorts a deck's questions by how well they're known, weakest deck first", () => {
  const strong = deck(2, { 0: { box: 3, due: today, at: 1 }, 1: { box: 2, due: today, at: 1 } }, { id: "s" });
  const weak = deck(4, { 0: { box: 0, due: today, at: 1 }, 1: { box: 1, due: today, at: 1 }, 2: { box: 3, due: today, at: 1 } }, { id: "w" });
  const { known, learning, missed, fresh, share } = deckStats(weak);
  assert.deepEqual([known, learning, missed, fresh, share], [1, 1, 1, 1, 0.25]);
  assert.deepEqual(rankDecks([strong, weak]).map((s) => s.deck.id), ["w", "s"]);
});
test("daily numbers fall back to old sessions, and scores join a day's sessions", () => {
  const d = deck(1, {}, { sessions: [{ id: "2", when: "2026-12-18", right: 3, of: 4 }, { id: "1", when: "2026-12-18", right: 1, of: 4 }, { id: "0", when: "2026-12-10", right: 1, of: 1 }] });
  assert.deepEqual(lastDays({ decks: [d], log: { [today]: { pc: { n: 7, right: 5, focus: 60 } } } }, today, 2).map((x) => [x.day, x.n, x.right]), [["2026-12-18", 8, 4], [today, 7, 5]]);
  assert.deepEqual(scores([d]).map((s) => [s.day, s.percent]), [["2026-12-10", 100], ["2026-12-18", 50]]);
});

const missed = { question: "What does beneficence mean?", answer: "doing good", given: "fairness", lesson: "Beneficence means doing good for the patient. Justice means fairness." };
test("keeps an explanation only when it stays inside the lesson", async () => {
  const tries = (...texts: string[]) => { let i = 0; return explainInside(missed, async () => texts[i++]); };
  assert.equal(await tries("Beneficence is about doing good. Fairness is what justice means."), "Beneficence is about doing good. Fairness is what justice means.");
  assert.equal(await tries("It was written by Hippocrates in 400.", "It means doing good."), "It means doing good.");
  assert.equal(await tries("It comes from the Belmont Report.", "See page 1979 of it."), undefined);
  assert.ok(isMissed(missed) && !isMissed({ ...missed, given: "" }) && !isMissed(null));
});
test("takes the lesson around the quote", () => {
  const far = "Filler sentence that is not needed here at all. ".repeat(200), lesson = `${far}\n\nCells\n\nMitochondria make most of the energy.\n\nRibosomes make proteins.\n\n${far}`;
  const part = partAround(lesson, "Mitochondria make most of the energy.");
  assert.ok(part.includes("Ribosomes make proteins.") && part.includes("Cells") && part.length < 5000);
  assert.equal(partAround(lesson, "Not there."), "Not there.");
});
