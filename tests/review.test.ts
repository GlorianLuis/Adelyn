import test from "node:test";
import assert from "node:assert/strict";
import { backupText, readBackup, readLessons, restore } from "../lib/backup/backup.ts";
import { addDays, dueCards, nextReview, resumable } from "../lib/decks/review.ts";
import type { Deck, Review, Shared } from "../lib/decks/types.ts";
import { upgradeDeck } from "../lib/decks/upgrade.ts";

const today = "2026-12-30";
const q = (question: string) => ({ kind: "typed" as const, question, answer: "a", accepted: [], wrong: [], quote: "line" });
const deck = (more: Partial<Deck> = {}): Deck => ({ ...upgradeDeck({ id: "d", name: "D", color: "#fff", questions: ["0", "1", "2", "3"].map(q), sessions: [] }, 0), ...more });
const r = (box: number, due: string): Review => ({ box, due, at: 1 });

test("right answers wait longer each time, across a new year, and a miss starts over", () => {
  let review: Review | undefined, day = today;
  const gaps = [];
  for (let i = 0; i < 6; i++) { review = nextReview(review, true, day, 1); gaps.push(review.due); day = review.due; }
  assert.deepEqual(gaps.slice(0, 3), ["2026-12-31", "2027-01-03", "2027-01-10"]);
  assert.equal(review!.box, 5);
  assert.deepEqual(nextReview(review, false, day, 2), { box: 0, due: day, at: 2, since: today, left: 2 });
});
test("extra practice does not push a question away", () => assert.equal(nextReview(r(2, addDays(today, 3)), true, today, 9).due, addDays(today, 3)));
test("studies missed, then due, then new, and leaves the rest", () => {
  const d = deck({ review: { "d-q1": r(3, "2026-12-29"), "d-q2": r(0, today), "d-q3": r(1, "2026-12-31") } });
  assert.deepEqual(dueCards(d, today).map((c) => c.question), ["2", "1", "0"]);
});
test("resuming skips deleted questions", () => {
  const progress = { ids: ["d-q0", "gone", "d-q2"], right: [false, true] };
  assert.deepEqual(resumable(deck({ progress })), { ids: ["d-q0", "d-q2"], right: [false] });
  assert.equal(resumable(deck({ progress: { ids: ["d-q0", "gone"], right: [true] } })), null);
});
test("upgrades decks from the first version, keeping progress", () => {
  const d = upgradeDeck({ id: "x", name: "X", color: "#fff", questions: [q("a"), q("b")], sessions: [{ when: today, right: 1, of: 2 }], progress: [true] }, 3);
  assert.deepEqual(d.progress, { ids: ["x-q0", "x-q1"], right: [true] });
  assert.deepEqual(upgradeDeck(d, 0), d);
});

const all = (more: Partial<Shared> = {}): Shared => ({ decks: [], deleted: [], profile: { name: "A", goal: 10, changedAt: 0 }, streakDays: [], today, answered: {}, readNotices: [], log: {}, milestones: {}, exams: [], events: [], removedEvents: [], ...more });
test("a backup restores deleted decks once and keeps newer work", () => {
  const file = readBackup(backupText(all({ decks: [deck()], streakDays: ["2026-12-01"], deleted: ["newer"] })))!;
  const now = all({ deleted: ["d"], decks: [deck({ id: "newer" })], answered: { me: 3 } });
  const once = restore(now, file), twice = restore(once, file);
  assert.deepEqual(once.decks.map((d) => d.id).sort(), ["d~", "newer"]);
  assert.equal(twice.decks.length, 2);
  assert.deepEqual([once.streakDays, once.answered, once.today], [["2026-12-01"], { me: 3 }, today]);
});
test("rejects files that are not backups", () => {
  for (const bad of ["", "hello", "{}", '{"app":"adelyn"}', '{"app":"adelyn","decks":[{"id":"x"}]}', '{"app":"adelyn","decks":[null]}']) assert.equal(readBackup(bad), null);
});
test("a backup carries the lessons too", () => {
  const text = backupText(all({ decks: [deck()] }), { d: "The lesson." });
  assert.ok(readBackup(text));
  assert.deepEqual(readLessons(text), { d: "The lesson." });
  assert.deepEqual(readLessons('{"app":"adelyn"}'), {});
});
