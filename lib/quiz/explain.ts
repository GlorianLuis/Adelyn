import { plain, staysInside } from "./faithful.ts";
import { paragraphs } from "./sentence.ts";

/** What an explanation may use: the question, and the part of the lesson it came from. */
export type Missed = { question: string; answer: string; given: string; lesson: string };
const AROUND = 4000;
export const LONGEST_PART = 8000;

/** The lesson around a quote, whole paragraphs at a time. Only the quote when it can't be found. */
export function partAround(lesson: string, quote: string) {
  const all = paragraphs(lesson), line = plain(quote);
  let first = all.findIndex((p) => plain(p).includes(line)), last = first;
  if (first < 0) return quote;
  let size = all[first].length;
  for (let grew = true; grew;) {
    grew = false;
    if (first > 0 && size + all[first - 1].length <= AROUND) { size += all[--first].length; grew = true; }
    if (last < all.length - 1 && size + all[last + 1].length <= AROUND) { size += all[++last].length; grew = true; }
  }
  return size > LONGEST_PART ? quote : all.slice(first, last + 1).join("\n");
}

export function isMissed(v: unknown): v is Missed {
  const m = v as Missed;
  const text = (x: unknown, most: number) => typeof x === "string" && x.trim().length > 0 && x.length <= most;
  return !!m && text(m.question, 2000) && text(m.answer, 500) && text(m.given, 500) && text(m.lesson, LONGEST_PART);
}

/** An explanation is only kept when it brings in no name or number of its own. It gets two tries. */
export async function explainInside(missed: Missed, ask: (missed: Missed, again: boolean) => Promise<string>) {
  const source = [missed.lesson, missed.question, missed.answer, missed.given].join("\n");
  for (const again of [false, true]) {
    const text = (await ask(missed, again)).trim();
    if (text && text.length <= 900 && staysInside(text, source)) return text;
  }
  return undefined;
}
