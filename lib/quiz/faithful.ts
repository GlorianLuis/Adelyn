import type { Question, Style } from "./types.ts";

/** Evens out spacing, case, quotes and dashes so only the words are compared. */
export function plain(text: string) {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, "-")
    .replace(/\s+/g, " ").trim();
}

/** Whole-word search, so "ion" is not found inside "nation". */
function hasPhrase(text: string, phrase: string) {
  const edge = (c: string | undefined) => !c || !/[\p{L}\p{N}]/u.test(c);
  for (let at = text.indexOf(phrase); phrase && at !== -1; at = text.indexOf(phrase, at + 1)) {
    if (edge(text[at - 1]) && edge(text[at + phrase.length])) return true;
  }
  return false;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const texts = (v: unknown) => (Array.isArray(v) ? v.filter(isText).map((t) => t.trim()) : []);

/**
 * Looks for a number or name in a question that the lesson never mentions, since
 * that can only be outside knowledge. Counts up to 20 are fine ("Which 3 ...").
 */
function outsideFacts(lesson: string) {
  const inner = [...lesson.matchAll(/(?<=[\p{L}\p{N},] )\p{L}[\p{L}'’]*/gu)].map((m) => m[0]);
  // Where most words have capitals, as in German or a list of titles, a capital says nothing.
  const namesStandOut = inner.filter((w) => /^\p{Lu}/u.test(w)).length < inner.length * 0.3;
  const known = plain(lesson), digits = known.replace(/(?<=\d),(?=\d)/g, "");
  return (question: string) => {
    const numbers = question.replace(/(?<=\d),(?=\d)/g, "").match(/\d+(\.\d+)?/g) ?? [];
    if (numbers.some((n) => Number(n) > 20 && !new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?!\\d)`).test(digits))) return true;
    if (!namesStandOut) return false;
    const names = [...question.matchAll(/(?<=[\p{Ll}\p{N},] )\p{Lu}[\p{L}'’]{2,}/gu)].map((m) => plain(m[0]).replace(/'s?$/, ""));
    return names.some((n) => !known.includes(n) && !known.includes(n.replace(/s$/, "")));
  };
}

/** True when a text has no name or number that its source lacks. */
export const staysInside = (text: string, source: string) => !outsideFacts(source)(text);

/**
 * Keeps only questions whose quote is really in the lesson and whose answer is
 * really in that quote, and that add no name or number of their own. Everything else the AI sent is thrown away.
 */
export function keepFaithful(raw: unknown, lesson: string, style: Style): Question[] {
  if (!Array.isArray(raw)) return [];
  const source = plain(lesson), outside = outsideFacts(lesson);
  const seen = new Set<string>();
  const kept: Question[] = [];

  for (const item of raw) {
    const { kind, question, answer, quote, wrong, accepted } = (item ?? {}) as Record<string, unknown>;
    if ((kind !== "choice" && kind !== "typed") || (style !== "both" && kind !== style)) continue;
    if (!isText(question) || !isText(answer) || !isText(quote)) continue;

    const q = plain(question), a = plain(answer), line = plain(quote);
    const fact = `${line}|${a}`;
    if (line.length < 8 || !source.includes(line) || !hasPhrase(line, a)) continue;
    if (hasPhrase(q, a) || outside(question) || seen.has(q) || seen.has(fact)) continue;

    const options = [...new Map(texts(wrong).map((w) => [plain(w), w])).values()].filter((w) => plain(w) !== a);
    if (kind === "choice" && options.length < 3) continue;

    seen.add(q).add(fact);
    kept.push({
      kind, question: question.trim(), answer: answer.trim(), quote: quote.trim(),
      accepted: kind === "typed" ? texts(accepted) : [],
      wrong: kind === "choice" ? options.slice(0, 3) : [],
    });
  }
  return kept;
}
