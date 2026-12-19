import test from "node:test";
import assert from "node:assert/strict";
import type { Deck, Shared } from "../lib/decks/types.ts";
import { isShared, merge } from "../lib/sync/merge.ts";

const deck = (id: string, more: Partial<Deck> = {}): Deck => ({ id, name: id, color: "#fff", nameAt: 0, removed: [], review: {}, createdAt: 1, progressAt: 0, sessions: [],
  questions: [{ id: "q1", changedAt: 0, kind: "typed", question: "q", answer: "a", accepted: [], wrong: [], quote: "q a" }], ...more });
const side = (more: Partial<Shared> = {}): Shared => ({ decks: [], deleted: [], profile: { name: "Adelyn", goal: 10, changedAt: 0 },
  streakDays: [], today: "2026-12-16", answered: {}, readNotices: [], log: {}, milestones: {}, exams: [], events: [], removedEvents: [], ...more });
const s = (id: string, when = "2026-12-16") => ({ id, when, right: 1, of: 1 });

const phone = side({ decks: [deck("bio", { sessions: [s("1")], progress: { ids: ["q1", "q2"], right: [true] }, progressAt: 5 }), deck("new", { createdAt: 9 })], answered: { phone: 6 }, streakDays: ["2026-12-15"] });
const laptop = side({ decks: [deck("bio", { sessions: [s("2")], progressAt: 8 }), deck("old")], deleted: ["old"], answered: { laptop: 4 }, profile: { name: "Addie", goal: 10, changedAt: 3 } });

test("keeps both devices' decks and sessions, newest first", () => {
  const m = merge(phone, laptop);
  assert.deepEqual(m.decks.map((d) => d.id), ["new", "bio"]);
  assert.deepEqual(m.decks[1].sessions.map((x) => x.id), ["2", "1"]);
});
test("a deleted deck stays deleted", () => assert.ok(!merge(side({ decks: [deck("old")] }), laptop).decks.some((d) => d.id === "old")));
test("a finished quiz is not reopened by an older device", () => assert.equal(merge(phone, laptop).decks[1].progress, undefined));
test("adds up answers across devices and counts the streak", () => assert.deepEqual(merge(phone, laptop).streakDays, ["2026-12-15", "2026-12-16"]));
test("yesterday's answers do not count today", () => {
  const m = merge(side({ today: "2026-12-15", answered: { phone: 9 } }), side({ answered: { laptop: 2 } }));
  assert.deepEqual([m.today, m.answered, m.streakDays], ["2026-12-16", { laptop: 2 }, []]);
});
test("the latest name wins", () => assert.equal(merge(laptop, phone).profile.name, "Addie"));
test("order and repeats do not matter", () => {
  const saved = (v: Shared) => JSON.parse(JSON.stringify(v));
  const m = merge(phone, laptop);
  assert.deepEqual(saved(m), saved(merge(laptop, phone)));
  assert.deepEqual(saved(m), saved(merge(merge(m, phone), laptop)));
});
test("rejects damaged data", () => {
  assert.ok(isShared(phone));
  for (const bad of [null, [], {}, { ...phone, decks: [{ id: "x" }] }, { ...phone, answered: null }]) assert.ok(!isShared(bad));
});
test("joins question edits, deletions, names and reviews from both sides", () => {
  const card = (id: string, changedAt = 0, question = "q") => ({ ...deck("x").questions[0], id, changedAt, question });
  const a = side({ decks: [deck("bio", { name: "New name", nameAt: 5, questions: [card("1", 9, "fixed"), card("2"), card("3")], review: { 1: { box: 2, due: "2026-12-20", at: 4 } } })] });
  const b = side({ decks: [deck("bio", { questions: [card("1"), card("3")], removed: ["2"], review: { 1: { box: 0, due: "2026-12-16", at: 7 } }, sessions: [s("1")] })] });
  for (const m of [merge(a, b), merge(b, a)]) {
    const [d] = m.decks;
    assert.equal(d.name, "New name");
    assert.deepEqual(d.questions.map((q) => [q.id, q.question]), [["1", "fixed"], ["3", "q"]]);
    assert.equal(d.review[1].box, 0);
  }
});
