"use client";
import { useEffect, useRef, useState, type DragEvent, type MouseEvent } from "react";
import { clock, dayText, eventsOn, minutes, reviewsOn, sideBySide, timeText } from "@/lib/calendar/calendar";
import type { State } from "@/lib/decks/store";
import { EventChip, ReviewLines, type Actions } from "./DayItems";

const HOUR = 52;
const minuteNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const minuteAt = (e: MouseEvent<HTMLElement>) => ((e.clientY - e.currentTarget.getBoundingClientRect().top) / HOUR) * 60;

/** One or more days side by side, with the hours down the left. */
export function TimeView({ state, days, actions }: { state: State; days: string[]; actions: Actions }) {
  const body = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(minuteNow);
  const single = days.length === 1;
  const columns = { gridTemplateColumns: `var(--hours) repeat(${days.length}, minmax(0, 1fr))` };

  useEffect(() => {
    // Opens at 7 AM, or an hour before now when it's later than that.
    body.current!.scrollTop = Math.max(7, Math.min(16, Math.floor(minuteNow() / 60) - 1)) * HOUR;
    const timer = setInterval(() => setNow(minuteNow()), 30_000);
    return () => clearInterval(timer);
  }, []);

  function drop(e: DragEvent<HTMLElement>, day: string) {
    e.preventDefault();
    const at = minuteAt(e);
    actions.onDrop(day, (grabbedAt) => Math.round((at - grabbedAt) / 15) * 15);
  }

  return (
    <div className="time glass" ref={body}>
      <div className="time-head" style={columns}>
        <span />
        {days.map((day) => (
          <div key={day} className="time-day">
            <button className="time-name" aria-current={day === state.today ? "date" : undefined} aria-label={dayText(day, { weekday: "long", month: "long", day: "numeric" })} disabled={single} onClick={() => actions.onDay(day)}>
              {dayText(day, { weekday: "short" })}<b>{Number(day.slice(8))}</b>
            </button>
            <div className="time-all" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); actions.onDrop(day); }}>
              {eventsOn(state.events, day).filter((e) => !e.start).map((event) => <EventChip key={event.id} event={event} day={day} actions={actions} />)}
              {single ? <ReviewLines state={state} day={day} /> : <ReviewTotal state={state} day={day} actions={actions} />}
            </div>
          </div>
        ))}
      </div>
      <div className="time-grid" style={{ ...columns, height: 24 * HOUR, backgroundSize: `100% ${HOUR}px` }}>
        <div className="hours" aria-hidden="true">{Array.from({ length: 23 }, (_, i) => <span key={i} style={{ top: (i + 1) * HOUR }}>{timeText(clock((i + 1) * 60))}</span>)}</div>
        {days.map((day) => (
          <div key={day} className="time-column" onClick={(e) => actions.onNew(day, Math.max(0, Math.min(1410, Math.floor(minuteAt(e) / 30) * 30)))} onDragOver={(e) => e.preventDefault()} onDrop={(e) => drop(e, day)}>
            {sideBySide(eventsOn(state.events, day).filter((e) => e.start)).map(({ event, column, of }) => {
              const start = minutes(event.start), long = minutes(event.end) - start;
              return (
                <button key={event.id} className={`time-event kind-${event.kind} ${long < 45 ? "short" : ""}`} draggable={event.repeat === "none"} title={event.title}
                  style={{ top: (start / 60) * HOUR, height: (Math.max(30, long) / 60) * HOUR - 2, left: `${(column / of) * 100}%`, width: `calc(${100 / of}% - 4px)` }}
                  onDragStart={(e) => { e.dataTransfer.setData("text/plain", event.title); actions.onDrag(event, day, minuteAt(e)); }}
                  onClick={(e) => { e.stopPropagation(); actions.onOpen(event, day); }}>
                  <strong>{event.title}</strong><small>{timeText(event.start)} to {timeText(event.end)}</small>
                </button>
              );
            })}
            {day === state.today && <span className="now-line" style={{ top: (now / 60) * HOUR }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewTotal({ state, day, actions }: { state: State; day: string; actions: Actions }) {
  const n = reviewsOn(state.decks, day, state.today).reduce((sum, r) => sum + r.n, 0);
  return n > 0 && <button className="event-chip review" onClick={() => actions.onDay(day)}><span>{n} to review</span></button>;
}
