"use client";
import { useState } from "react";
import { dayText, KINDS, REPEATS, timeText } from "@/lib/calendar/calendar";
import type { CalendarEvent } from "@/lib/calendar/types";
import type { Deck } from "@/lib/decks/store";
import { Dialog } from "../shared/Dialog";

const long = (day: string) => dayText(day, { weekday: "long", month: "long", day: "numeric" });

type Props = {
  event: CalendarEvent; day: string; deck?: Deck; onClose: () => void;
  /** "one" means only this day of a repeating event. */
  onEdit: (one: boolean) => void; onDelete: (one: boolean) => void;
};

/** What an event says, for the day it was opened on. */
export function EventDetails({ event, day, deck, onEdit, onDelete, onClose }: Props) {
  const [asking, setAsking] = useState<"edit" | "delete">();
  const repeats = event.repeat !== "none";

  if (asking) {
    const word = asking === "edit" ? "Edit" : "Delete", act = asking === "edit" ? onEdit : onDelete;
    return (
      <Dialog key={asking} title={`${word} this event?`} onClose={onClose}>
        <p className="muted">{repeats ? `“${event.title}” repeats. You can ${asking} only ${long(day)}, or every one.` : `“${event.title}” will be gone from the calendar.`}</p>
        <div className="dialog-actions">
          <button className="text-button event-cancel" onClick={() => setAsking(undefined)}>Cancel</button>
          {repeats && <button className="secondary" onClick={() => act(true)}>{word} This Day</button>}
          <button className={asking === "edit" ? "primary" : "danger"} onClick={() => act(false)}>{repeats ? `${word} All` : word}</button>
        </div>
      </Dialog>
    );
  }
  return (
    <Dialog key="details" title={event.title} kind="sheet" onClose={onClose}>
      <div className={`event-details kind-${event.kind}`}>
        <p className="event-kind"><i />{KINDS.find((k) => k.value === event.kind)?.label}</p>
        <p>{event.endDay > event.day ? `${long(event.day)} to ${long(event.endDay)}` : long(day)}</p>
        <p className="muted">{event.start ? `${timeText(event.start)} to ${timeText(event.end)}` : "All day"}</p>
        {repeats && <p className="muted">{REPEATS.find((r) => r.value === event.repeat)?.label}{event.until && `, until ${dayText(event.until, { month: "long", day: "numeric", year: "numeric" })}`}</p>}
        {event.note && <p className="event-note">{event.note}</p>}
        {deck && <a className="secondary event-deck" href={`#/study/${deck.id}`}>Study {deck.name}</a>}
      </div>
      <div className="dialog-actions">
        <button className="text-button card-delete" onClick={() => setAsking("delete")}>Delete</button>
        <button className="secondary" onClick={onClose}>Close</button>
        <button className="primary" onClick={() => (repeats ? setAsking("edit") : onEdit(false))}>Edit</button>
      </div>
    </Dialog>
  );
}
