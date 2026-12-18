"use client";
import { useState } from "react";
import { dayText, timeText } from "@/lib/calendar/calendar";
import { searchEvents } from "@/lib/calendar/search";
import type { CalendarEvent } from "@/lib/calendar/types";
import type { State } from "@/lib/decks/store";
import { Dialog } from "../shared/Dialog";

const MOST = 50;

/** Finds events by title, notes or type. A repeating event is listed once, on its next day. */
export function SearchDialog({ state, onOpen, onClose }: { state: State; onOpen: (event: CalendarEvent, day: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const found = searchEvents(state.events, query, state.today);
  const date = (day: string) => dayText(day, { weekday: "short", month: "short", day: "numeric", year: day.slice(0, 4) === state.today.slice(0, 4) ? undefined : "numeric" });

  return (
    <Dialog title="Search Events" kind="sheet" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); if (found[0]) onOpen(found[0].event, found[0].day); }}>
        <input className="event-search" type="text" enterKeyHint="search" autoComplete="off" aria-label="Search events" placeholder="Title, notes or type" value={query} onChange={(e) => setQuery(e.target.value)} />
      </form>
      <div className="search-results">
        <p className="muted small" role="status">{!query.trim() ? "Past and coming events both show up here." : found.length ? `${found.length} found` : "No events match that."}</p>
        {found.slice(0, MOST).map(({ event, day }) => (
          <button key={event.id} className={`day-row kind-${event.kind} ${day < state.today ? "past" : ""}`} onClick={() => onOpen(event, day)}>
            <i /><span><strong>{event.title}</strong><small>{date(day)}{event.start ? `, ${timeText(event.start)}` : ""}{event.repeat !== "none" && ", repeats"}</small></span>
          </button>
        ))}
        {found.length > MOST && <p className="muted small">Showing the first {MOST}. Add another word to narrow it down.</p>}
      </div>
      <div className="dialog-actions"><button className="secondary" onClick={onClose}>Close</button></div>
    </Dialog>
  );
}
