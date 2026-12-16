import type { Question, Style } from "./types.ts";
import { keepFaithful, plain } from "./faithful.ts";
import { applyFixes } from "./review.ts";
import { wholeSentences } from "./sentence.ts";

const SECTION = 10_000;
const MOST_SECTIONS = 6;

/** Cuts a long lesson into parts at line or sentence ends, so no part gets skimmed. */
export function sections(lesson: string) {
  const size = Math.max(SECTION, Math.ceil((lesson.length / MOST_SECTIONS) * 1.1));
  const parts: string[] = [];
  let rest = lesson;
  while (rest.length > size) {
    const window = rest.slice(0, size);
    const cut = Math.max(window.lastIndexOf("\n"), window.lastIndexOf(". ") + 1);
    const at = cut > size / 2 ? cut : size;
    parts.push(rest.slice(0, at));
    rest = rest.slice(at);
  }
  return [...parts, rest].map((p) => p.trim()).filter(Boolean);
}

/** The lines of the lesson that no question is based on yet. */
export function uncovered(lesson: string, questions: Question[]) {
  const quotes = questions.map((q) => plain(q.quote));
  const lines = lesson.split(/(?<=[.!?])\s+|\n+/).map((l) => l.trim()).filter((l) => l.length >= 25);
  return { lines: lines.filter((l) => { const p = plain(l); return !quotes.some((q) => q.includes(p) || p.includes(q)); }), of: lines.length };
}

type Write = (text: string, style: Style, leftovers: boolean) => Promise<unknown>;

type Extras = {
  /** Runs before going back for missed lines. */
  onCheck?: () => void;
  /** Text still being read from pictures, so the rest of the lesson doesn't wait for it. */
  later?: Promise<string>;
  /** A second look at the finished questions. Returns the ones to reword or drop. */
  review?: (lesson: string, questions: Question[]) => Promise<unknown>;
};

/**
 * Asks about every part of the lesson, then goes back once for the lines that
 * were missed. "partial" means a part failed, so coverage is not complete.
 */
export async function coverLesson(lesson: string, style: Style, write: Write, { onCheck, later = Promise.resolve(""), review }: Extras = {}) {
  const ask = (text: string) => Promise.allSettled(sections(text).map((part) => write(part, style, false)));
  const [first, [extra, second]] = await Promise.all([ask(lesson), later.then(async (text) => [text, await ask(text)] as const)]);
  if (extra) lesson = `${lesson}\n\n${extra}`;
  const results = [...first, ...second];
  const raw = results.flatMap((r) => (r.status === "fulfilled" && Array.isArray(r.value) ? r.value : []));
  const failed = results.find((r) => r.status === "rejected");
  if (failed && !raw.length) throw failed.reason;

  let questions = keepFaithful(raw, lesson, style);
  let partial = !!failed;
  const missed = uncovered(lesson, questions);
  // After a failure, asking again right away would most likely fail too.
  if (!failed && missed.lines.length > missed.of * 0.1) {
    onCheck?.();
    try {
      const more = await write(missed.lines.join("\n"), style, true);
      questions = keepFaithful([...raw, ...(Array.isArray(more) ? more : [])], lesson, style);
    } catch { partial = true; }
  }
  if (review && questions.length) {
    // The questions already passed every check, so without a second look they are still fine to use.
    try { questions = applyFixes(questions, await review(lesson, questions), lesson, style); } catch { /* Busy or over the limit. */ }
  }
  const whole = wholeSentences(lesson);
  return { questions: inLessonOrder(questions, lesson).map((q) => ({ ...q, quote: whole(q.quote) })), partial, lesson };
}

function inLessonOrder(questions: Question[], lesson: string) {
  const source = plain(lesson);
  return questions.map((q) => ({ q, at: source.indexOf(plain(q.quote)) })).sort((a, b) => a.at - b.at).map(({ q }) => q);
}
