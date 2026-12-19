import test from "node:test";
import assert from "node:assert/strict";
import type { Deck, Shared, State } from "../lib/decks/types.ts";
import { groupDecks, pickMixed, subjectsOf, tidyName } from "../lib/subjects/subjects.ts";
import { isShared, merge } from "../lib/sync/merge.ts";

const deck = (id: string, subject?: string, subjectAt = subject === undefined ? undefined : 1): Deck => ({ id, name: id, color: "#fff", nameAt: 0, removed: [], review: {}, createdAt: 1, progressAt: 0, sessions: [], questions: [], ...(subjectAt ? { subject, subjectAt } : {}) });
const side = (decks: Deck[]): Shared => ({ decks, deleted: [], profile: { name: "A", goal: 10, changedAt: 0 }, streakDays: [], today: "2026-12-19", answered: {}, readNotices: [], log: {}, milestones: {}, exams: [], events: [], removedEvents: [] });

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

test("mixes what each deck has for today, and a round limits it", () => {
  const full = (id: string, n: number, review: Deck["review"] = {}): Deck => ({ ...deck(id, "Nursing"), review, questions: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, changedAt: 0, kind: "typed", question: "q", answer: "a", accepted: [], wrong: [], quote: "" })) });
  const today = "2026-12-19", later = { box: 1, due: "2026-12-25", at: 5 };
  const decks = [full("a", 8), full("b", 6, { b0: later, b1: { ...later, at: 9 } })];
  const exam = { id: "e", title: "Final", kind: "exam" as const, note: "", day: "2026-12-24", endDay: "2026-12-24", start: "", end: "", repeat: "none" as const, until: "", skipped: [], deckId: "a", changedAt: 1 };
  const pick = (round: number, all = false) => pickMixed({ decks, events: [exam], today, settings: { round } as State["settings"] }, decks, all).map((m) => m.card.id).sort();
  // Deck a has 2 a day until the exam, and deck b has 4 that are new.
  assert.deepEqual(pick(0), ["a0", "a1", "b2", "b3", "b4", "b5"]);
  assert.equal(pick(3).length, 3);
  assert.equal(pick(0, true).length, 14);
  assert.ok(!pick(12, true).some((id) => id === "b0" || id === "b1"));
});
test("a session that grew on one device replaces the shorter copy", () => {
  const at = (right: number, of: number) => side([{ ...deck("a"), sessions: [{ id: "s", when: "2026-12-19", right, of }] }]);
  for (const m of [merge(at(1, 2), at(1, 5)), merge(at(1, 5), at(1, 2))]) assert.equal(m.decks[0].sessions[0].of, 5);
  assert.equal(merge(at(1, 5), at(2, 5)).decks[0].sessions[0].right, 2);
});
