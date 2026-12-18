import { eventsOn, reviewsOn, timeText } from "@/lib/calendar/calendar";
import type { CalendarEvent } from "@/lib/calendar/types";
import { count, type State } from "@/lib/decks/store";

/** What every view can do with an event. */
export type Actions = {
  onOpen: (event: CalendarEvent, day: string) => void;
  onNew: (day: string, start?: number) => void;
  onDay: (day: string) => void;
  /** Only one-time events can be dragged. A repeating one would move on every day. */
  onDrag: (event: CalendarEvent, day: string, grabbedAt: number) => void;
  onDrop: (day: string, start?: (grabbedAt: number) => number) => void;
};

/** A one-line event. */
export function EventChip({ event, day, actions }: { event: CalendarEvent; day: string; actions: Actions }) {
  return (
    <button className={`event-chip kind-${event.kind} ${event.start ? "timed" : ""}`} draggable={event.repeat === "none"} title={event.title}
      onDragStart={(e) => { e.dataTransfer.setData("text/plain", event.title); actions.onDrag(event, day, 0); }}
      onClick={(e) => { e.stopPropagation(); actions.onOpen(event, day); }}>
      {event.start && <><i /><small>{timeText(event.start)}</small></>}<span>{event.title}</span>
    </button>
  );
}

/** Questions coming back that day. Only today's can be studied now, so only those are links. */
export function ReviewLines({ state, day }: { state: State; day: string }) {
  return reviewsOn(state.decks, day, state.today).map(({ deck, n }) => {
    const text = <><span>{deck.name}</span><small>{count(n, "question")} to review</small></>;
    return day === state.today ? <a key={deck.id} className="review-line" href={`#/study/${deck.id}`}>{text}</a> : <p key={deck.id} className="review-line">{text}</p>;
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
