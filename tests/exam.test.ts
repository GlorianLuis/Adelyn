import test from "node:test";
import assert from "node:assert/strict";
import type { Deck } from "../lib/decks/types.ts";
import { answered, grade, isExam, isItemRight, isOver, isResult, newExam, pickExam, secondsText } from "../lib/exam/exam.ts";

const deck = (id: string, n: number, kind: "typed" | "choice" = "typed"): Deck => ({ id, name: id, color: "#fff", nameAt: 0, removed: [], review: {}, createdAt: 1, progressAt: 0, sessions: [],
  questions: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, changedAt: 0, kind, question: "q", answer: "Skull", accepted: [], wrong: kind === "choice" ? ["b", "c", "d"] : [], quote: "" })) });

test("a small deck gets its share next to a big one", () => {
  const items = pickExam([deck("big", 50), deck("small", 4), deck("mid", 10)], 12);
  const from = (id: string) => items.filter((i) => i.deckId === id).length;
  assert.deepEqual([items.length, from("big"), from("small"), from("mid")], [12, 4, 4, 4]);
  assert.equal(new Set(items.map((i) => i.card.id)).size, 12);
  assert.deepEqual([pickExam([deck("a", 3)], 10).length, pickExam([deck("a", 3), deck("b", 30)], 0).length], [3, 33]);
  assert.deepEqual([...pickExam([deck("c", 1, "choice")], 1)[0].options].sort(), ["Skull", "b", "c", "d"]);
});
test("the time limit follows the clock, and no limit never ends", () => {
  const items = pickExam([deck("a", 10)], 0), timed = newExam("x", items, 60, 1000), free = newExam("x", items, 0, 1000);
  assert.equal(timed.end, 601_000);
  assert.deepEqual([isOver(timed, 600_999), isOver(timed, 601_000), isOver(free, 1e15)], [false, true, false]);
  assert.ok(!isOver({ ...timed, done: { seconds: 1, before: {}, fixed: [] } }, 1e15));
});
test("grades by deck, and an empty answer is wrong", () => {
  const exam = { ...newExam("x", [...pickExam([deck("a", 2)], 0), ...pickExam([deck("b", 2, "choice")], 0)], 0, 0), given: ["the skulls", " ", "Skull", "b"] };
  assert.deepEqual([0, 1, 2, 3].map((i) => isItemRight(exam, i)), [true, false, true, false]);
  const { right, of, decks } = grade(exam);
  assert.deepEqual([right, of, decks.get("a"), decks.get("b"), answered(exam)], [2, 4, { right: 1, of: 2 }, { right: 1, of: 2 }, 3]);
  const fixed = { ...exam, given: ["cranium", "", "Skull", "b"], done: { seconds: 5, before: {}, fixed: [exam.items[0].card.id, exam.items[1].card.id] } };
  assert.equal(grade(fixed).right, 2);
});
test("rejects damaged saves", () => {
  const exam = newExam("x", pickExam([deck("a", 2)], 0), 30, 5);
  assert.ok(isExam(JSON.parse(JSON.stringify(exam))));
  for (const bad of [null, {}, { ...exam, given: [""] }, { ...exam, at: 2 }, { ...exam, items: [] }]) assert.ok(!isExam(bad));
  assert.ok(isResult({ id: "x", when: "2026-12-19", right: 1, of: 2, seconds: 9, decks: ["a"] }) && !isResult({ id: "x" }));
  assert.deepEqual([45, 60, 1190].map(secondsText), ["45 sec", "1 min", "20 min"]);
});
