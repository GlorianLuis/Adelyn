import { addDays } from "../decks/review.ts";
import { clock, minutes, weekday, weekStart } from "./calendar.ts";
import type { EventKind, Repeat } from "./types.ts";

/** What was understood from a title such as "Anatomy quiz Friday 3pm". The words used are taken out of "title". */
export type Quick = { title: string; day?: string; start?: string; end?: string; repeat?: Repeat; kind?: EventKind };

const WEEKDAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const FULL_DAY = "sunday|monday|tuesday|wednesday|thursday|friday|saturday";
const ANY_DAY = `${FULL_DAY}|sun|mon|tues?|wed|thur?s?|fri|sat`;
const MONTH = "jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?";
const HALF = "([ap])\\.?m\\b\\.?";
const HOUR = "(\\d{1,2})(?::([0-5]\\d))?";

const KIND_WORDS: [EventKind, RegExp][] = [
  ["study", /^(study|review|read|revise|practice)\b/i],
  ["exam", /\b(exams?|midterms?|finals?|quiz|quizzes|tests?)\b/i],
  ["assignment", /\b(assignments?|homework|papers?|essays?|projects?|reports?|due|submit|submission)\b/i],
  ["class", /\b(class|classes|lectures?|labs?|seminars?|tutorials?)\b/i],
  ["study", /\b(study|studying|review|reading|revision)\b/i],
];

/** Minutes after midnight. Without AM or PM, 1 to 7 means the afternoon. */
function toMinutes(hour: string, minute = "00", half?: string) {
  const h = Number(hour);
  if (half) return h < 1 || h > 12 ? undefined : ((h % 12) + (half.toLowerCase() === "p" ? 12 : 0)) * 60 + Number(minute);
  return h > 23 ? undefined : (h + (h >= 1 && h <= 7 && !hour.startsWith("0") ? 12 : 0)) * 60 + Number(minute);
}

/** Null for a date that doesn't exist, such as February 30. */
function toDay(year: number, month: number, date: number) {
  const day = `${year}-${String(month).padStart(2, "0")}-${String(date).padStart(2, "0")}`;
  const d = new Date(`${day}T12:00`);
  return d.getMonth() + 1 === month && d.getDate() === date ? day : undefined;
}

/**
 * Reads a day, time, repeat and type out of a title. Short or unclear words, such as
 * "sat" or "3/4", only count at the end or after "on", so normal titles stay whole.
 */
export function readQuick(typed: string, today: string, now: number): Quick {
  let text = ` ${typed.trim()} `;
  const take = (pattern: string) => {
    const found = new RegExp(`\\s${pattern}(?=[\\s,.]|$)`, "i").exec(text);
    if (found) text = `${text.slice(0, found.index)} ${text.slice(found.index + found[0].length).trimStart()}`.trimEnd() + " ";
    return found;
  };
  const out: Quick = { title: "" };
  const before = text;

  // Repeats
  let named: string | undefined;
  const everyDay = take(`every\\s+(${ANY_DAY})`);
  if (everyDay) { out.repeat = "weekly"; named = everyDay[1]; }
  else if (take("(?:every\\s+weekday|(?:from\\s+)?mon(?:day)?\\s*(?:to|-|–)\\s*fri(?:day)?)") || take("weekdays(?=\\s*$)")) out.repeat = "weekdays";
  else for (const [repeat, word, short] of [["daily", "day", "daily"], ["weekly", "week", "weekly"], ["monthly", "month", "monthly"], ["yearly", "year", "yearly"]] as const)
    if (take(`every\\s*${word}`) || take(`${short}(?=\\s*$)`)) { out.repeat = repeat; break; }

  // Times
  let start: number | undefined, end: number | undefined;
  const save = text;
  const range = take(`(?:from\\s+|at\\s+)?${HOUR}\\s*(?:${HALF})?\\s*(?:-|–|to|until)\\s*${HOUR}\\s*${HALF}`) ?? take(`(?:from\\s+|at\\s+)?${HOUR}\\s*${HALF}\\s*(?:-|–|to|until)\\s*${HOUR}`);
  if (range) {
    const [, h1, m1, half1, h2, m2, half2] = range;
    end = toMinutes(h2, m2, half2 ?? half1);
    start = toMinutes(h1, m1, half1 ?? half2);
    // "11 to 1pm" starts in the morning, and "11am to 1" ends in the afternoon.
    if (start !== undefined && end !== undefined && start >= end) { if (!half1) start -= 720; else if (!half2) end += 720; }
    if (end === 0) end = 1440;
    if (start === undefined || end === undefined || start < 0 || end <= start || end > 1440) { start = end = undefined; text = save; }
  }
  if (start === undefined) {
    const one = take(`(?:at\\s+|by\\s+)?${HOUR}\\s*${HALF}`) ?? take("(?:at\\s+|by\\s+)?(\\d{1,2}):([0-5]\\d)") ?? take("at\\s+(\\d{1,2})");
    if (one) { start = toMinutes(one[1], one[2], one[3]); if (start === undefined) text = save; }
    else if (take("(?:at\\s+|by\\s+)?noon")) start = 720;
  }
  if (start !== undefined) {
    const long = end === undefined ? take("for\\s+(\\d+(?:\\.5)?|an?)\\s*(hours?|hrs?|h|minutes?|mins?)") : null;
    const length = long ? (long[1].startsWith("a") ? 1 : Number(long[1])) * (long[2].startsWith("m") ? 1 : 60) : 60;
    out.start = clock(start);
    out.end = clock(Math.min(1440, Math.max(end ?? start + length, start + 5)));
  }

  // Days
  const year = Number(today.slice(0, 4));
  const onDate = (month: number, date: string, y?: string) => {
    if (y) return toDay(Number(y), month, Number(date));
    const day = toDay(year, month, Number(date));
    return day && day >= today ? day : toDay(year + 1, month, Number(date)) ?? day;
  };
  const monthNumber = (name: string) => MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  const find = (): string | undefined => {
    if (named) return nextWeekday(named);
    if (take("today")) return today;
    if (take("(?:tomorrow|tmrw|tmr)")) return addDays(today, 1);
    let m = take("in\\s+(\\d{1,2}|an?)\\s+(days?|weeks?)");
    if (m) return addDays(today, (m[1].startsWith("a") ? 1 : Number(m[1])) * (m[2].startsWith("w") ? 7 : 1));
    if ((m = take(`(?:on\\s+|by\\s+)?(${MONTH})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(20\\d\\d))?`))) return onDate(monthNumber(m[1]), m[2], m[3]);
    if ((m = take(`(?:on\\s+|by\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH})(?:,?\\s+(20\\d\\d))?`))) return onDate(monthNumber(m[2]), m[1], m[3]);
    if ((m = take("(?:(?:on|by)\\s+)(\\d{1,2})/(\\d{1,2})(?:/(20\\d\\d))?") ?? take("(\\d{1,2})/(\\d{1,2})/(20\\d\\d)") ?? take("(\\d{1,2})/(\\d{1,2})(?=\\s*$)"))) return onDate(Number(m[1]), m[2], m[3]);
    if ((m = take(`(?:on\\s+|by\\s+)?next\\s+(${ANY_DAY})`))) return addDays(weekStart(today), 7 + WEEKDAYS.indexOf(m[1].slice(0, 3).toLowerCase()));
    if ((m = take(`(?:on|by|this)\\s+(${ANY_DAY})`) ?? take(`(${FULL_DAY})`) ?? take(`(${ANY_DAY})(?=\\s*$)`))) return nextWeekday(m[1]);
  };
  // A weekday that is today means today, unless that time has already passed.
  const nextWeekday = (name: string) => {
    const wait = (WEEKDAYS.indexOf(name.slice(0, 3).toLowerCase()) - weekday(today) + 7) % 7;
    return addDays(today, wait || (out.start && minutes(out.start) <= now ? 7 : 0));
  };
  const beforeDay = text;
  out.day = find();
  if (!out.day) { delete out.day; text = beforeDay; }

  out.kind = KIND_WORDS.find(([, words]) => words.test(typed.trim()))?.[0];
  if (!out.kind) delete out.kind;
  out.title = text === before ? typed.trim() : text.replace(/\s+/g, " ").replace(/\s+([,.])/g, "$1").trim().replace(/[\s,\-–]+$/, "").replace(/\s+(on|at|by|from)$/i, "").replace(/^[\s,\-–]+/, "");
  return out;
}
