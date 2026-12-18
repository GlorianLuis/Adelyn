"use client";
import { useEffect, useRef, useState } from "react";
import { dayText, eventsOn, monthDays, reviewsOn } from "@/lib/calendar/calendar";
import { count, type State } from "@/lib/decks/store";
import { Icon } from "../shared/icons";
import { DayList, EventChip, type Actions } from "./DayItems";

const CHIP = 27, HEAD = 36;

export function MonthView({ state, date, phone, actions }: { state: State; date: string; phone: boolean; actions: Actions }) {
  const grid = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(3);
  const all = monthDays(date), weeks = all.length / 7;

  // A taller window fits more events in a day.
  useEffect(() => {
    const watch = new ResizeObserver(([box]) => setRoom(Math.max(1, Math.floor((box.contentRect.height / weeks - HEAD) / CHIP))));
    watch.observe(grid.current!);
    return () => watch.disconnect();
  }, [weeks]);

  return (
    <>
      <div className="planner-month glass">
        <div className="month-names" aria-hidden="true">{all.slice(0, 7).map((d) => <span key={d}>{dayText(d, { weekday: phone ? "narrow" : "short" })}</span>)}</div>
        <div className="month-grid" ref={grid} style={{ gridTemplateRows: `repeat(${weeks}, minmax(0, 1fr))` }}>{all.map((day) => {
          const events = eventsOn(state.events, day), reviews = reviewsOn(state.decks, day, state.today).reduce((n, r) => n + r.n, 0);
          const total = events.length + (reviews ? 1 : 0), shown = total > room ? room - 1 : room;
          const name = dayText(day, { weekday: "long", month: "long", day: "numeric" });
          return (
            <div key={day} className={`month-day ${day.slice(0, 7) === date.slice(0, 7) ? "" : "other"} ${phone && day === date ? "picked" : ""}`}
              onClick={() => { if (!phone) actions.onNew(day); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); actions.onDrop(day); }}>
              <button className="day-number" aria-current={day === state.today ? "date" : undefined} aria-pressed={phone ? day === date : undefined}
                aria-label={`${name}${events.length ? `, ${count(events.length, "event")}` : ""}${reviews ? `, ${reviews} to review` : ""}`}
                onClick={(e) => { e.stopPropagation(); actions.onDay(day); }}>{Number(day.slice(8))}</button>
              {!phone && state.streakDays.includes(day) && <span className="lit studied" title="Daily goal reached"><Icon name="flame" size={18} /></span>}
              {phone ? <span className="dots">{events.slice(0, 3).map((e) => <i key={e.id} className={`kind-${e.kind}`} />)}{reviews > 0 && <i className="dot-review" />}</span> : <>
                {events.slice(0, shown).map((event) => <EventChip key={event.id} event={event} day={day} actions={actions} />)}
                {reviews > 0 && events.length < shown && <button className="event-chip review" onClick={(e) => { e.stopPropagation(); actions.onDay(day); }}><span>{reviews} to review</span></button>}
                {total > shown && <button className="event-chip more" onClick={(e) => { e.stopPropagation(); actions.onDay(day); }}><span>{total - shown} more</span></button>}
              </>}
            </div>
          );
        })}</div>
      </div>
      {phone && <section className="picked-day">
        <h2>{dayText(date, { weekday: "long", month: "long", day: "numeric" })}</h2>
        <DayList state={state} day={date} actions={actions} />
        {!eventsOn(state.events, date).length && !reviewsOn(state.decks, date, state.today).length && <p className="muted">Nothing planned.</p>}
      </section>}
    </>
  );
}
