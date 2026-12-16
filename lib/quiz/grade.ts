import type { Question } from "./types.ts";
import { plain } from "./faithful.ts";

const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

/** Only the words that matter: no capitals, accents, punctuation, "the", plural s, or "two" versus "2". */
function bare(text: string) {
  return plain(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/&/g, " and ")
    .replace(/(?<=[\p{L}\d])-|-(?!\d)/gu, " ").replace(/(\d),(?=\d{3})/g, "$1").replace(/[^\p{L}\p{N}\s.%+-]/gu, "").replace(/\.(?!\d)/g, "")
    .split(/\s+/).filter((w) => w && !["the", "a", "an"].includes(w))
    .map((w) => (NUMBERS.includes(w) ? String(NUMBERS.indexOf(w)) : w.length > 3 ? w.replace(/(?<!s)s$/, "") : w)).join(" ");
}

export function isRight(question: Pick<Question, "answer" | "accepted">, given: string) {
  const squash = (text: string) => bare(text).replace(/ /g, "") || plain(text);
  return plain(given) !== "" && [question.answer, ...question.accepted].some((a) => squash(a) === squash(given));
}
