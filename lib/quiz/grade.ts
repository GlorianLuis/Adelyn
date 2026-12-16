import type { Question } from "./types.ts";
import { plain } from "./faithful.ts";

const bare = (text: string) =>
  plain(text).replace(/[^\p{L}\p{N}\s.%+-]/gu, "").replace(/\.$/, "").replace(/^(the|a|an) /, "").replace(/\s+/g, " ").trim();

export function isRight(question: Question, given: string) {
  const mine = bare(given);
  return mine !== "" && [question.answer, ...question.accepted].some((a) => bare(a) === mine);
}
