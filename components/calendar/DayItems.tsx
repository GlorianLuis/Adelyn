import { eventsOn, timeText } from "@/lib/calendar/calendar";
import type { CalendarEvent } from "@/lib/calendar/types";
import { studyLink, workOn } from "@/lib/decks/plan";
import { count, type State } from "@/lib/decks/store";

/** What every view can do with an event. */
export type Actions = {
  onOpen: (event: CalendarEvent, day: string) => void;
  onNew: (day: string, start?: number) => void;
  onDay: (day: string) => void;
  /** Dragging a repeating event moves only the day that was dragged. */
  onDrag: (event: CalendarEvent, day: string, grabbedAt: number) => void;
  onDrop: (day: string, start?: (grabbedAt: number) => number) => void;
};

/** A one-line event. */
export function EventChip({ event, day, actions }: { event: CalendarEvent; day: string; actions: Actions }) {
  return (
    <button className={`event-chip kind-${event.kind} ${event.start ? "timed" : ""}`} draggable title={event.title}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", event.title); actions.onDrag(event, day, 0); }}
      onClick={(e) => { e.stopPropagation(); actions.onOpen(event, day); }}>
      {event.start && <><i /><small>{timeText(event.start)}</small></>}<span>{event.title}</span>
    </button>
  );
}

/** Everything to study on a day, such as "12 to study" before an exam or "3 to review". */
export function workText(state: State, day: string) {
  const work = workOn(state, day), n = work.reduce((sum, w) => sum + w.n, 0);
  return n ? `${n} to ${work.some((w) => w.exam) ? "study" : "review"}` : "";
}

/** Questions planned or coming back that day. Only today's can be studied now, so only those are links. */
export function ReviewLines({ state, day }: { state: State; day: string }) {
  return workOn(state, day).map(({ deck, n, exam }) => {
    const text = <><span>{deck.name}</span><small>{exam ? `${count(n, "question")} for ${exam.event.title}` : `${count(n, "question")} to review`}</small></>;
    return day === state.today ? <a key={deck.id} className="review-line" href={studyLink(state, deck)}>{text}</a> : <p key={deck.id} className="review-line">{text}</p>;
  });
}

/** Everything on a day as a list, for the schedule and for phones. */
export function DayList({ state, day, actions }: { state: State; day: string; actions: Actions }) {
  return (
    <div className="day-list">
      {eventsOn(state.events, day).map((event) => (
        <button key={event.id} className={`day-row kind-${event.kind}`} onClick={() => actions.onOpen(event, day)}>
          <i /><span><strong>{event.title}</strong><small>{event.start ? `${timeText(event.start)} to ${timeText(event.end)}` : "All day"}</small></span>
        </button>
      ))}
      <ReviewLines state={state} day={day} />
    </div>
  );
}
