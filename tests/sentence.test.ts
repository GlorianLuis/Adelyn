import test from "node:test";
import assert from "node:assert/strict";
import { paragraphs, wholeSentences } from "../lib/quiz/sentence.ts";
import { splitByAnswer } from "../lib/quiz/highlight.ts";

const lesson = `Quality of Life
● Subjective appraisal of factors that make life
worth living and contribute to a positive experience.
● Medical Futility
Assisted suicide
A person ends their own life with medication that was prescribed by a
physician for that purpose. Dr. Cruz explained this in class. It is not the same as with-
drawing treatment.

1. Autonomy
2. Justice
The Greek word is "eu"`;
const whole = wholeSentences(lesson);

test("puts a sentence broken across lines back together", () => {
  assert.equal(whole("physician for that purpose."), "A person ends their own life with medication that was prescribed by a physician for that purpose.");
  assert.equal(whole("● Subjective appraisal of factors that make life"), "Subjective appraisal of factors that make life worth living and contribute to a positive experience.");
  assert.equal(whole("It is not the same as"), "It is not the same as with-drawing treatment.");
});
test("stops at headings, list items and other sentences", () => {
  assert.equal(whole("Medical Futility"), "Medical Futility");
  assert.equal(whole("2. Justice"), "2. Justice");
  assert.equal(whole("Cruz explained this"), "Dr. Cruz explained this in class.");
  assert.equal(whole("the greek word is “eu”"), 'The Greek word is "eu"');
});
test("leaves a quote alone when it can't be found or the sentence is too long", () => {
  assert.equal(whole("not in the lesson"), "not in the lesson");
  const long = `${"word ".repeat(200)}end.`;
  assert.equal(wholeSentences(long)("word end."), "word end.");
});
test("marks the answer, whole words only and in any case", () => {
  assert.deepEqual(splitByAnswer("A physician's nation has Ion (ion).", "ion"), ["A physician's nation has ", "Ion", " (", "ion", ")."]);
  assert.deepEqual(splitByAnswer("It costs $5 (five).", "$5"), ["It costs ", "$5", " (five)."]);
  assert.deepEqual(splitByAnswer("No match", "x"), ["No match"]);
});
test("shows a lesson as paragraphs, headings and list items", () => {
  assert.deepEqual(paragraphs(lesson).slice(0, 5), ["Quality of Life", "● Subjective appraisal of factors that make life worth living and contribute to a positive experience.", "● Medical Futility", "Assisted suicide",
    "A person ends their own life with medication that was prescribed by a physician for that purpose. Dr. Cruz explained this in class. It is not the same as with-drawing treatment."]);
  assert.deepEqual(paragraphs(""), []);
  const notes = ["The first note has one whole sentence in it.", "The second note has one whole sentence too."];
  assert.deepEqual(paragraphs(notes.join("\n")), notes);
});
