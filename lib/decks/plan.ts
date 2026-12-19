import { nearestDay } from "../calendar/search.ts";
import { daysBetween } from "../calendar/calendar.ts";
import type { CalendarEvent } from "../calendar/types.ts";
import { addDays, dueCards, resumable, WAIT } from "./review.ts";
import type { Card, Deck } from "./types.ts";

type Data = { decks: Deck[]; events: CalendarEvent[]; today: string };
export type Exam = { event: CalendarEvent; day: string };
/** What to do for an exam. "fresh" is how many new questions are today's share, and "today" also counts the ones back for review. */
export type Plan = Exam & { fresh: number; today: number; perDay: Map<string, number> };
/** Questions to study on a day. "exam" is set when they're part of a plan. */
export type Work = { deck: Deck; n: number; exam?: Exam };

/** Exams from today on, soonest first. */
export const comingExams = ({ events, today }: Pick<Data, "events" | "today">): Exam[] => events.filter((e) => e.kind === "exam")
  .flatMap((event) => { const day = nearestDay(event, today); return day && day >= today ? [{ event, day }] : []; })
  .sort((a, b) => a.day.localeCompare(b.day) || a.event.start.localeCompare(b.event.start));

/**
 * Spreads a deck's new questions over the days before an exam (ark, 2026-12-19). With three
 * or more days, the last one is only for review. It's worked out again from what was really
 * answered, so a missed day makes the next ones a little bigger instead of being lost.
 */
export function makePlan(deck: Deck, exam: Exam, today: string): Plan {
  const study = Math.max(1, daysBetween(today, exam.day)), learning = study >= 3 ? study - 1 : study;
  const counts = new Array<number>(study).fill(0);
  // Guesses when a question comes back, as if every answer is right.
  const visit = (at: number, box: number) => {
    while (at < study) { counts[at]++; box = Math.min(box + 1, WAIT.length - 1); at += WAIT[box]; }
  };
  let left = 0, startedToday = 0;
  for (const q of deck.questions) {
    const review = deck.review[q.id];
    if (!review) { left++; continue; }
    if (review.since === today) startedToday++;
    visit(Math.max(0, daysBetween(today, review.due)), review.box);
  }
  const fresh = Math.min(left, Math.max(0, Math.ceil((left + startedToday) / learning) - startedToday));
  for (let day = 0; day < learning; day++) {
    const share = day === 0 ? fresh : Math.ceil(left / (learning - day));
    for (let i = 0; i < share; i++) visit(day, 0);
    left -= share;
  }
  return { ...exam, fresh, today: counts[0], perDay: new Map(counts.map((n, i) => [addDays(today, i), n])) };
}

/** Today's part of a plan: missed and due questions, then today's share of new ones. */
export function planCards(deck: Deck, plan: Plan, today: string): Card[] {
  let fresh = plan.fresh;
  return dueCards(deck, today).filter((c) => deck.review[c.id] || fresh-- > 0);
}

// Decks and events are replaced when they change, never edited, so the last answer can be reused.
let last: Data & { plans: Map<string, Plan>; work: Map<string, Work[]> } | undefined;

function schedule({ decks, events, today }: Data) {
  if (last?.decks === decks && last.events === events && last.today === today) return last;
  const exams = comingExams({ events, today }), plans = new Map<string, Plan>(), work = new Map<string, Work[]>();
  const add = (day: string, item: Work) => { if (item.n) work.set(day, [...(work.get(day) ?? []), item]); };
  for (const deck of decks) {
    const exam = exams.find((e) => e.event.deckId === deck.id), plan = exam && makePlan(deck, exam, today);
    if (plan) { plans.set(deck.id, plan); for (const [day, n] of plan.perDay) add(day, { deck, n, exam }); }
    const back = new Map<string, number>();
    for (const q of deck.questions) {
      const review = deck.review[q.id];
      if (!review) continue;
      const day = review.due < today ? today : review.due;
      if (!plan?.perDay.has(day)) back.set(day, (back.get(day) ?? 0) + 1);
    }
    for (const [day, n] of back) add(day, { deck, n });
  }
  return (last = { decks, events, today, plans, work });
}

export const planOf = (data: Data, deckId: string) => schedule(data).plans.get(deckId);
/** What there is to study on a day. Late reviews count toward today. */
export const workOn = (data: Data, day: string) => schedule(data).work.get(day) ?? [];

/** Questions a deck has for today: its part of the plan, or everything that's due. */
export const toStudy = (data: Data, deck: Deck) => planOf(data, deck.id)?.today ?? dueCards(deck, data.today).length;

/** Where studying a deck starts: an unfinished quiz, today's part of a plan, or whatever is due. */
export const studyLink = (data: Data, deck: Deck) => `#/study/${deck.id}${!resumable(deck) && planOf(data, deck.id) ? "/plan" : ""}`;

export function untilText(day: string, today: string) {
  const n = daysBetween(today, day);
  return n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
}
