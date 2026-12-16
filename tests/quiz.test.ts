import test from "node:test";
import assert from "node:assert/strict";
import { keepFaithful } from "../lib/quiz/faithful.ts";
import { isRight } from "../lib/quiz/grade.ts";

const lesson = "Plants take in carbon dioxide and release oxygen\nas a by-product. The plant’s chlorophyll absorbs sunlight.";
const good = { kind: "choice", question: "Which gas is released?", answer: "oxygen", accepted: [], wrong: ["Neon", "Helium", "Argon"], quote: "release oxygen as a by-product" };
const keeps = (change: object, style: "both" | "choice" | "typed" = "both") => keepFaithful([{ ...good, ...change }], lesson, style).length === 1;

test("keeps a question backed by the lesson, across line breaks and quote styles", () => {
  assert.ok(keeps({}));
  assert.ok(keeps({ kind: "typed", answer: "chlorophyll", question: "What absorbs sunlight?", quote: "The plant's chlorophyll absorbs sunlight." }));
});
test("drops an invented quote", () => assert.ok(!keeps({ quote: "Plants release oxygen at night." })));
test("drops an answer that is not in the quote", () => assert.ok(!keeps({ answer: "nitrogen" })));
test("drops an answer that is only part of a word", () => assert.ok(!keeps({ answer: "oxy" })));
test("drops a question that gives away the answer", () => assert.ok(!keeps({ question: "Is oxygen released?" })));
test("drops too few or repeated options", () => assert.ok(!keeps({ wrong: ["Neon", "neon", "Oxygen"] })));
test("drops the wrong style and repeats", () => {
  assert.ok(!keeps({}, "typed"));
  assert.equal(keepFaithful([good, good], lesson, "both").length, 1);
});
test("survives junk", () => assert.deepEqual(keepFaithful([null, 4, {}, { kind: "choice" }], lesson, "both"), []));
test("grades typed answers fairly", () => {
  const q = { ...good, kind: "typed" as const, accepted: ["O2"] };
  for (const yes of ["Oxygen", " the oxygen. ", "o2"]) assert.ok(isRight(q, yes), yes);
  for (const no of ["", "nitrogen", "oxygen and neon"]) assert.ok(!isRight(q, no), no);
});
test("ignores capitals, accents, plurals, hyphens and number words", () => {
  const same = (answer: string, given: string) => isRight({ answer, accepted: [] }, given);
  for (const [a, b] of [["Emilio Aguinaldo", "EMILIO aguinaldo"], ["chloroplasts", "Chloroplast"], ["José Rizal", "jose rizal"], ["two", "2"], ["by-product", "By Product"], ["semi-permeable", "semipermeable"], ["1,500", "1500"], ["DNA", "dna"], ["research & development", "Research and Development"], ["U.S.A.", "usa"]])
    assert.ok(same(a, b), `${a} / ${b}`);
  for (const [a, b] of [["mitosis", "meiosis"], ["-5", "5"], ["3.5", "35"], ["afferent", "efferent"], ["glass", "gla"], ["1898", "1896"]]) assert.ok(!same(a, b), `${a} / ${b}`);
});
test("drops a question that adds a name or number the lesson doesn't have", () => {
  for (const question of ["Which gas did Joseph Priestley find plants release?", "Which gas makes up 21 percent of air?", "Which gas, named in 1777, is released?"]) assert.ok(!keeps({ question }), question);
  for (const question of ["Which gas do Plants release?", "Which of the 3 is released?", "What gas is released when carbon dioxide is taken in?"]) assert.ok(keeps({ question }), question);
});
