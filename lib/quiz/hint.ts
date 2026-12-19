import { shuffle } from "../decks/review.ts";
import type { Question } from "./types.ts";

/** A small push: the first letter, or two wrong choices taken out. Undefined when it would give everything away. */
export function hintFor(q: Pick<Question, "kind" | "answer" | "wrong">): { text: string; cut: string[] } | undefined {
  if (q.kind === "choice") {
    const cut = shuffle(q.wrong).slice(0, Math.min(2, q.wrong.length - 1));
    return cut.length ? { text: cut.length === 1 ? "One wrong choice is out." : "Two wrong choices are out.", cut } : undefined;
  }
  const words = q.answer.trim().replace(/^(the|an|a)\s+/i, "").split(/\s+/), [first] = words[0];
  if (words.join("").length < 2) return undefined;
  return { text: `It starts with “${first}”${words.length > 1 ? ` and has ${words.length} words` : ""}.`, cut: [] };
}
