import test from "node:test";
import assert from "node:assert/strict";
import type { Deck, Shared } from "../lib/decks/types.ts";
import { isShared, merge } from "../lib/sync/merge.ts";

const deck = (id: string, more: Partial<Deck> = {}): Deck => ({ id, name: id, color: "#fff", createdAt: 1, progressAt: 0, sessions: [],
  questions: [{ kind: "typed", question: "q", answer: "a", accepted: [], wrong: [], quote: "q a" }], ...more });
const side = (more: Partial<Shared> = {}): Shared => ({ decks: [], deleted: [], profile: { name: "Adelyn", goal: 10, changedAt: 0 },
  streakDays: [], today: "2026-12-16", answered: {}, readNotices: [], ...more });
const s = (id: string, when = "2026-12-16") => ({ id, when, right: 1, of: 1 });

const phone = side({ decks: [deck("bio", { sessions: [s("1")], progress: [true], progressAt: 5 }), deck("new", { createdAt: 9 })], answered: { phone: 6 }, streakDays: ["2026-12-15"] });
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
