import { plain } from "./faithful.ts";

const LONGEST = 320;
const BULLET = /^[•●○▪■□◦‣⁃➢➤✓*·\uf0b7\uf0a7]/;
const NUMBER = /^(\(?\d{1,2}[.)]|\(?[a-zA-Z][.)])$/;
const ENDS = /[.!?]["'”’)\]]*$/;
const SHORT = /^\(?(dr|mr|mrs|ms|prof|st|vs|e\.g|i\.e|etc|no|fig|approx|jr|sr|inc|[a-z])\.$/i;
const LEADS_ON = /([,\-–—]|^(a|an|the|of|and|or|to|in|on|for|with|by|from|at|as|is|are|that|which|their|its))$/i;

/**
 * Finds the whole sentence around a quote. PDFs break sentences across lines,
 * so a quote can be just the tail of one. Only the lesson's own words are used,
 * and a quote that can't be placed safely comes back as it was.
 */
export function wholeSentences(lesson: string) {
  const words = [...lesson.matchAll(/\S+/g)].map((m) => ({ text: m[0], plain: plain(m[0]), at: m.index }));
  const lengths = lesson.split("\n").map((l) => l.trim().length).filter(Boolean).sort((a, b) => a - b);
  const wide = Math.max(40, (lengths[Math.floor(lengths.length * 0.9)] ?? 0) * 0.75);
  const starts: number[] = [];
  let all = "";
  for (const w of words) { starts.push(all.length); all += `${w.plain} `; }

  const gap = (i: number) => lesson.slice(words[i - 1].at + words[i - 1].text.length, words[i].at);
  /** Says if a new sentence, list item or heading starts at word i. */
  function fresh(i: number) {
    const before = words[i - 1].text, next = words[i].text, space = gap(i);
    if (BULLET.test(next)) return true;
    if (BULLET.test(before) && before.length === 1) return false;
    const ended = ENDS.test(before) && !SHORT.test(before) && !NUMBER.test(before);
    if (!space.includes("\n")) return ended && !/^\p{Ll}/u.test(next);
    if (/\n\s*\n/.test(space) || ended || /[:;]$/.test(before) || NUMBER.test(next)) return true;
    if (/^[\p{Ll}(]/u.test(next) || LEADS_ON.test(before)) return false;
    // A line that stops well before the edge, followed by a capital, is a heading or list item.
    const from = lesson.lastIndexOf("\n", words[i - 1].at) + 1;
    return words[i - 1].at + before.length - from < wide;
  }

  return (quote: string) => {
    const at = all.indexOf(plain(quote));
    if (at === -1) return quote;
    const end = at + plain(quote).length;
    let first = starts.findLastIndex((s) => s <= at), last = starts.findLastIndex((s) => s < end);
    while (first > 0 && !fresh(first)) first--;
    while (last < words.length - 1 && !fresh(last + 1)) last++;
    let text = "";
    for (let i = first; i <= last; i++) {
      // A word split by a hyphen at the end of a line goes back together.
      const split = i > first && gap(i).includes("\n") && /\p{L}-$/u.test(words[i - 1].text) && /^\p{Ll}/u.test(words[i].text);
      text += (i > first && !split ? " " : "") + words[i].text;
      if (text.length > LONGEST) return quote;
    }
    return text.replace(BULLET, "").trim();
  };
}
