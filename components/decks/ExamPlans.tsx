import { addDays } from "@/lib/decks/review";
import { comingExams, planOf, studyLink, untilText } from "@/lib/decks/plan";
import type { State } from "@/lib/decks/store";
import { Icon } from "../shared/icons";
import "./styles/exam-plans.css";

/** The next exams and today's part for each (ark, 2026-12-19). An exam with no deck says how to get a plan. */
export function ExamPlans({ state }: { state: State }) {
  const soon = comingExams(state).filter((e) => e.day <= addDays(state.today, 30)).slice(0, 3);
  if (!soon.length) return null;
  return (
    <ul className="exam-plans">{soon.map(({ event, day }) => {
      const deck = state.decks.find((d) => d.id === event.deckId), plan = deck && planOf(state, deck.id);
      const first = plan && plan.event.id !== event.id ? plan.event : undefined;
      return (
        <li key={event.id}>
          <Icon name="calendar" size={28} />
          <div>
            <strong>{event.title} {untilText(day, state.today)}</strong>
            <p className="muted small">{!deck ? "Link a deck to it to get a study plan." : first ? `Its plan starts after ${first.title}.`
              : plan?.today ? `${plan.today} to study today in ${deck.name}` : `Today’s part of ${deck.name} is done`}</p>
          </div>
          {!deck ? <a className="text-button" href={`#/calendar/${day}`}>Open Calendar</a>
            : !first && !!plan?.today && <a className="primary" href={studyLink(state, deck)}>Study</a>}
        </li>
      );
    })}</ul>
  );
}
