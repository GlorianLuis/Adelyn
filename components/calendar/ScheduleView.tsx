"use client";
import { useState } from "react";
import { days, dayText, eventsOn, reviewsOn } from "@/lib/calendar/calendar";
import { niceDay, type State } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import { DayList, type Actions } from "./DayItems";

/** Only the days with something on them, from "date" on. */
export function ScheduleView({ state, date, actions }: { state: State; date: string; actions: Actions }) {
  const [length, setLength] = useState(60);
  const busy = days(date, length).filter((day) => eventsOn(state.events, day).length || reviewsOn(state.decks, day, state.today).length);
  return (
    <div className="schedule glass">
      {busy.map((day) => (
        <section key={day}>
          <h2><button onClick={() => actions.onDay(day)}>{niceDay(day)}<small>{dayText(day, { weekday: "long" })}</small></button></h2>
          <DayList state={state} day={day} actions={actions} />
        </section>
      ))}
      {!busy.length && <div className="schedule-empty"><Buddy mood="sleeping" size={112} /><p>Nothing planned for these {length} days.</p></div>}
      <button className="text-button" onClick={() => setLength(length + 60)}>Show More Days</button>
    </div>
  );
}
