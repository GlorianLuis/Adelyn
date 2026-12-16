import test from "node:test";
import assert from "node:assert/strict";
import { coverLesson, sections, uncovered } from "../lib/quiz/cover.ts";

const fact = (n: number) => `The museum room number ${n} holds exactly item${n} inside.`;
const ask = (n: number) => ({ kind: "typed", question: `What is in room ${n}?`, answer: `item${n}`, accepted: [], wrong: [], quote: fact(n) });
const numbers = (text: string) => [...text.matchAll(/room number (\d+)/g)].map((m) => Number(m[1]));
const lesson = (n: number) => Array.from({ length: n }, (_, i) => fact(i)).join("\n");

test("splits long lessons without losing a word, in at most 6 parts", () => {
  for (const n of [5, 400, 1700]) {
    const parts = sections(lesson(n));
    assert.equal(parts.join("\n"), lesson(n));
    assert.ok(parts.length <= 6, String(parts.length));
  }
});
test("covers every fact, going back for the ones the AI skipped", async () => {
  const calls: boolean[] = [];
  const { questions, partial } = await coverLesson(lesson(400), "both", async (text, _style, leftovers) => {
    calls.push(leftovers);
    return numbers(text).filter((n) => leftovers || n % 2).map(ask);
  });
  assert.equal(questions.length, 400);
  assert.equal(questions[7].answer, "item7");
  assert.equal(uncovered(lesson(400), questions).lines.length, 0);
  assert.equal(calls.filter(Boolean).length, 1);
  assert.ok(!partial);
});
test("does not ask again when everything is covered", async () => {
  let calls = 0;
  await coverLesson(lesson(10), "both", async (text) => { calls++; return numbers(text).map(ask); });
  assert.equal(calls, 1);
});
test("says so when a part fails, and fails when all do", async () => {
  let first = true;
  const { questions, partial } = await coverLesson(lesson(400), "both", async (text) => { if (first) { first = false; throw new Error("x"); } return numbers(text).map(ask); });
  assert.ok(partial && questions.length > 0 && questions.length < 400);
  await assert.rejects(coverLesson(lesson(5), "both", async () => { throw new Error("x"); }));
});
test("writes from the text without waiting for the pictures, then covers those too", async () => {
  let ready = (_: string) => {};
  const asked: number[][] = [];
  const later = new Promise<string>((done) => { ready = done; });
  const { questions, partial } = await coverLesson(lesson(5), "both", async (text) => {
    asked.push(numbers(text));
    if (asked.length === 1) ready(fact(90));
    return numbers(text).map(ask);
  }, undefined, later);
  assert.deepEqual(asked, [[0, 1, 2, 3, 4], [90]]);
  assert.equal(questions.length, 6);
  assert.ok(!partial);
});
