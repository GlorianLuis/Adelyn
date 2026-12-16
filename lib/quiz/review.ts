import type { Question, Style } from "./types.ts";
import { keepFaithful } from "./faithful.ts";

/**
 * Applies a second look. Each fix is { n, question }: "n" counts from 1, and an
 * empty question drops it. Only the wording can change: the answer and lesson
 * line stay, and the new wording goes through every check again.
 */
export function applyFixes(questions: Question[], fixes: unknown, lesson: string, style: Style): Question[] {
  const byNumber = new Map<number, string>();
  for (const fix of Array.isArray(fixes) ? fixes : []) if (Number.isInteger(fix?.n)) byNumber.set(fix.n, typeof fix.question === "string" ? fix.question.trim() : "");
  return questions.flatMap((q, i) => {
    const wording = byNumber.get(i + 1);
    if (wording === undefined) return [q];
    return wording ? keepFaithful([{ ...q, question: wording }], lesson, style) : [];
  });
}
