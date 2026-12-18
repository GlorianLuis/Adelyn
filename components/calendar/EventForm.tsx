"use client";
import { useState, type FormEvent } from "react";
import { clock, KINDS, minutes, REPEATS, timeText } from "@/lib/calendar/calendar";
import { saveEvent } from "@/lib/calendar/store";
import type { CalendarEvent, Repeat } from "@/lib/calendar/types";
import type { Deck } from "@/lib/decks/store";
import { DatePicker } from "../shared/DatePicker";
import { Dialog } from "../shared/Dialog";
import { Select } from "../shared/Select";

/** Every 15 minutes, plus the event's own time if it falls between. */
const times = (from: number, to: number, own: string) => [...new Set([...Array.from({ length: 97 }, (_, i) => i * 15).filter((n) => n >= from && n <= to).map(clock), own])]
  .sort().map((value) => ({ value, label: timeText(value) }));

type Props = { event: CalendarEvent; isNew: boolean; decks: Deck[]; onClose: () => void; onSaved: (saved: boolean) => void };

/** A new event when "isNew", or changes to one that exists. */
export function EventForm({ event, isNew, decks, onClose, onSaved }: Props) {
  const [e, setEvent] = useState(event);
  const [untitled, setUntitled] = useState(false);
  const set = (change: Partial<CalendarEvent>) => setEvent((now) => ({ ...now, ...change }));
  const allDay = !e.start, repeats = e.repeat !== "none";
  // A deck deleted since then can't be chosen again.
  const deckId = decks.some((d) => d.id === e.deckId) ? e.deckId : "";

  function setStart(start: string) {
    const end = Math.min(1440, minutes(start) + minutes(e.end) - minutes(e.start));
    set({ start, end: clock(end) });
  }
  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const title = e.title.trim();
    if (!title) { setUntitled(true); ev.currentTarget.querySelector<HTMLElement>("#event-title")?.focus(); return; }
    onSaved(saveEvent({ ...e, title, deckId, note: e.note.trim(), endDay: allDay && !repeats ? e.endDay : e.day, until: repeats ? e.until : "", skipped: repeats ? e.skipped : [] }));
  }

  return (
    <Dialog title={isNew ? "New Event" : "Edit Event"} kind="sheet" onClose={onClose}>
      <form className="event-form" onSubmit={submit} noValidate>
        <label className="field" htmlFor="event-title">Title</label>
        <input id="event-title" type="text" autoComplete="off" maxLength={120} placeholder="Anatomy midterm" value={e.title} aria-invalid={untitled} onChange={(ev) => { set({ title: ev.target.value }); setUntitled(false); }} />
        <p className="error" role="alert">{untitled && "Give it a title."}</p>

        <fieldset className="kinds"><legend className="field">Type</legend>{KINDS.map((k) => (
          <label key={k.value} className={`kind-${k.value}`}><input type="radio" name="kind" checked={e.kind === k.value} onChange={() => set({ kind: k.value })} /><i />{k.label}</label>
        ))}</fieldset>

        <div className="event-pair">
          <DatePicker heading label={allDay && !repeats ? "First day" : "Day"} value={e.day} onChange={(day) => set({ day, endDay: e.endDay < day ? day : e.endDay, until: e.until && e.until < day ? "" : e.until })} />
          {allDay && !repeats && <DatePicker heading label="Last day" min={e.day} value={e.endDay} onChange={(endDay) => set({ endDay })} />}
        </div>
        <label className="all-day"><input type="checkbox" checked={allDay} onChange={(ev) => set(ev.target.checked ? { start: "", end: "" } : { start: "09:00", end: "10:00", endDay: e.day })} />All day</label>
        {!allDay && <div className="event-pair">
          <Select label="Starts" options={times(0, 1425, e.start)} value={e.start} onChange={setStart} />
          <Select label="Ends" options={times(minutes(e.start) + 15, 1440, e.end)} value={e.end} onChange={(end) => set({ end })} />
        </div>}
        <div className="event-pair">
          <Select label="Repeat" options={REPEATS} value={e.repeat} onChange={(repeat) => set({ repeat: repeat as Repeat })} />
          {repeats && <DatePicker heading label="Until" none="No end date" min={e.day} value={e.until} onChange={(until) => set({ until })} />}
        </div>
        {decks.length > 0 && <Select label="Deck to study (optional)" options={[{ value: "", label: "None" }, ...decks.map((d) => ({ value: d.id, label: d.name }))]} value={deckId} onChange={(id) => set({ deckId: id })} />}
        <label className="field" htmlFor="event-note">Notes (optional)</label>
        <textarea id="event-note" className="short" value={e.note} onChange={(ev) => set({ note: ev.target.value })} />
        {!isNew && event.repeat !== "none" && <p className="muted small">Changes apply to every day it repeats on.</p>}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
}
