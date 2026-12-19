import test from "node:test";
import assert from "node:assert/strict";
import type { Deck, Shared } from "../lib/decks/types.ts";
import { groupDecks, subjectsOf, tidyName } from "../lib/subjects/subjects.ts";
import { isShared, merge } from "../lib/sync/merge.ts";

const deck = (id: string, subject?: string, subjectAt = subject === undefined ? undefined : 1): Deck => ({ id, name: id, color: "#fff", nameAt: 0, removed: [], review: {}, createdAt: 1, progressAt: 0, sessions: [], questions: [], ...(subjectAt ? { subject, subjectAt } : {}) });
const side = (decks: Deck[]): Shared => ({ decks, deleted: [], profile: { name: "A", goal: 10, changedAt: 0 }, streakDays: [], today: "2026-12-19", answered: {}, readNotices: [], log: {}, milestones: {}, events: [], removedEvents: [] });

test("groups decks by subject in order, with the rest last", () => {
  const decks = [deck("a", "Year 10"), deck("b"), deck("c", "Year 2"), deck("d", "Year 10"), deck("e", "")];
  assert.deepEqual(subjectsOf(decks), ["Year 2", "Year 10"]);
  assert.deepEqual(groupDecks(decks).map((g) => [g.name, g.decks.map((d) => d.id)]), [["Year 2", ["c"]], ["Year 10", ["a", "d"]], ["", ["b", "e"]]]);
  assert.deepEqual(groupDecks([deck("a", "Ethics")]).map((g) => g.name), ["Ethics"]);
});
test("a typed subject reuses the one that's already there", () => {
  assert.deepEqual(["  anatomy ", "Bio   chem", "   ", "x".repeat(60)].map((n) => tidyName(n, ["Anatomy"])), ["Anatomy", "Bio chem", "", "x".repeat(40)]);
});
test("the latest subject wins on every device, also when it was taken off", () => {
  const pairs: [Deck, Deck, string | undefined][] = [
    [deck("a", "Old", 1), deck("a", "New", 2), "New"], [deck("a", "Old", 1), deck("a", "", 2), ""],
    [deck("a"), deck("a", "New", 2), "New"], [deck("a"), deck("a"), undefined], [deck("a", "One", 2), deck("a", "Two", 2), "Two"],
  ];
  for (const [x, y, wanted] of pairs) for (const m of [merge(side([x]), side([y])), merge(side([y]), side([x]))]) assert.equal(m.decks[0].subject, wanted);
});
test("data without subjects is fine, and damaged ones are refused", () => {
  assert.ok(isShared(side([deck("a"), deck("b", "Ethics")])));
  assert.ok(!isShared(side([{ ...deck("a"), subject: 5 } as unknown as Deck])));
});
