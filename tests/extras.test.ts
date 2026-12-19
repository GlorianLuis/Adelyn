import test from "node:test";
import assert from "node:assert/strict";
import { addDays, dueCards, nextReview, timesLeft } from "../lib/decks/review.ts";
import { searchCards } from "../lib/decks/search.ts";
import type { Card, Deck, Review } from "../lib/decks/types.ts";
import { highest, joinMilestones, milestoneText, newMilestones, nextMilestones } from "../lib/progress/milestones.ts";
import { hintFor } from "../lib/quiz/hint.ts";
import { streakOf } from "../lib/streak/streak.ts";

const today = "2026-12-19", tomorrow = "2026-12-20";
const card = (id: string, more: Partial<Card> = {}): Card => ({ id, changedAt: 0, kind: "typed", question: `q${id}`, answer: "a", accepted: [], wrong: [], quote: "", ...more });
const deck = (questions: Card[], review: Deck["review"] = {}, more: Partial<Deck> = {}): Deck => ({ id: "d", name: "Anatomy", color: "#fff", nameAt: 0, removed: [], createdAt: 1, progressAt: 0, sessions: [], questions, review, ...more });
/** Days ago, from the first number to the last. */
const ago = (from: number, to: number) => Array.from({ length: from - to + 1 }, (_, i) => addDays(today, i - from));

test("a guess or a hint comes back tomorrow and doesn't count as known or fixed", () => {
  const fresh = nextReview(undefined, true, today, 1, true);
  assert.deepEqual([fresh.box, fresh.due, timesLeft(fresh)], [0, tomorrow, 0]);
  const known = nextReview({ box: 4, due: today, at: 1 }, true, today, 2, true);
  assert.deepEqual([known.box, known.due], [1, tomorrow]);
  const early = nextReview({ box: 4, due: "2026-12-30", at: 1 }, true, today, 2, true);
  assert.equal(early.due, tomorrow);
  const missed = nextReview(nextReview(undefined, false, today, 1), true, today, 2, true);
  assert.equal(timesLeft(missed), 2);
  assert.deepEqual(nextReview(undefined, false, today, 1, true), nextReview(undefined, false, today, 1));
});
test("guessed questions aren't put before real mistakes", () => {
  const review: Record<string, Review> = { 1: { box: 0, due: "2026-12-18", at: 1, left: 0 }, 2: { box: 0, due: today, at: 1, left: 2 } };
  assert.deepEqual(dueCards(deck([card("1"), card("2")], review), today).map((c) => c.id), ["2", "1"]);
});

test("hints give the first letter, or take out two wrong choices", () => {
  assert.deepEqual(hintFor(card("1", { answer: "the Beneficence" })), { text: "It starts with “B”.", cut: [] });
  assert.equal(hintFor(card("1", { answer: "Florence Nightingale" }))!.text, "It starts with “F” and has 2 words.");
  const choice = hintFor(card("1", { kind: "choice", answer: "a", wrong: ["b", "c", "d"] }))!;
  assert.equal(choice.cut.length, 2);
  assert.ok(!choice.cut.includes("a"));
  assert.equal(hintFor(card("1", { kind: "choice", wrong: ["b", "c"] }))!.cut.length, 1);
  assert.equal(hintFor(card("1", { kind: "choice", wrong: ["b"] })), undefined);
  assert.equal(hintFor(card("1", { answer: "7" })), undefined);
});

test("counts a streak the same as before when there are no freezes", () => {
  assert.equal(streakOf(ago(3, 1), today).n, 3);
  assert.equal(streakOf(ago(3, 0), today).n, 4);
  assert.equal(streakOf(ago(5, 2), today).n, 0);
  assert.deepEqual(streakOf([], today), { n: 0, best: 0, freezes: 0, frozen: [] });
});
test("a freeze earned in 7 days covers one missed day, but not two", () => {
  const one = streakOf(ago(8, 2), today);
  assert.deepEqual([one.n, one.freezes, one.frozen], [7, 0, ["2026-12-18"]]);
  assert.equal(streakOf([...ago(8, 2), today], today).n, 8);
  const two = streakOf(ago(9, 3), today);
  assert.deepEqual([two.n, two.best], [0, 7]);
  assert.equal(streakOf(ago(39, 0), today).freezes, 2);
  assert.equal(streakOf(ago(16, 3), today).n, 14);
});

const solid: Review = { box: 2, due: today, at: 1 };
test("celebrates each milestone once, and only the highest of a kind", () => {
  const decks = [deck(Array.from({ length: 12 }, (_, i) => card(String(i))), Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, solid])))];
  const data = { decks, streakDays: ago(7, 1), today, milestones: { "streak-3": "2026-12-15" } };
  assert.deepEqual(newMilestones(data), ["streak-7", "known-10", "deck-d"]);
  assert.deepEqual(highest(["streak-3", "streak-14", "streak-7", "deck-d"]), ["deck-d", "streak-14"]);
  assert.deepEqual(newMilestones({ ...data, milestones: { "streak-3": today, "streak-7": today, "known-10": today, "deck-d": today } }), []);
  assert.deepEqual(nextMilestones(data).map((m) => [m.title, m.now, m.of]), [["14-day streak", 7, 14], ["25 questions known", 12, 25]]);
  assert.deepEqual(["streak-7", "deck-d", "deck-gone"].map((id) => milestoneText(id, decks)?.title), ["7-day streak", "All of Anatomy", undefined]);
  assert.ok(!newMilestones({ ...data, decks: [deck([card("1")], { 1: solid })] }).includes("deck-d"));
});
test("devices keep the first day of a milestone", () => {
  const a = { x: "2026-12-10", y: "2026-12-12" }, b = { x: "2026-12-11", z: "2026-12-01" };
  assert.deepEqual(joinMilestones(a, b), { x: "2026-12-10", y: "2026-12-12", z: "2026-12-01" });
  assert.deepEqual(joinMilestones(a, b), joinMilestones(b, a));
});

test("searches every deck, answers first, without minding accents or capitals", () => {
  const decks = [deck([card("1", { quote: "The skull guards it." }), card("2", { question: "What does the SKULL do?" })]), deck([card("3", { answer: "Skúll" }), card("4")], {}, { id: "e", name: "Bones of the skull" })];
  const found = searchCards(decks, " skull ");
  assert.deepEqual([found.cards.map((f) => f.card.id), found.decks.map((d) => d.id)], [["3", "2", "1"], ["e"]]);
  assert.deepEqual(searchCards(decks, "skull guards").cards.map((f) => f.card.id), ["1"]);
  assert.deepEqual(searchCards(decks, "  "), { decks: [], cards: [] });
});
