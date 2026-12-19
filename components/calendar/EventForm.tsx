"use client";
import { useState, type FormEvent } from "react";
import { clock, dayText, KINDS, minutes, REPEATS, timeText } from "@/lib/calendar/calendar";
import { readQuick } from "@/lib/calendar/quick";
import type { CalendarEvent, Repeat } from "@/lib/calendar/types";
import { dayKey, type Deck } from "@/lib/decks/store";
import { DatePicker } from "../shared/DatePicker";
import { Dialog } from "../shared/Dialog";
import { Select } from "../shared/Select";

/** Every 15 minutes, plus the event's own time if it falls between. */
const times = (from: number, to: number, own: string) => [...new Set([...Array.from({ length: 97 }, (_, i) => i * 15).filter((n) => n >= from && n <= to).map(clock), own])]
  .sort().map((value) => ({ value, label: timeText(value) }));
const minuteNow = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };

/** The parts of an event that typing a title can fill in. */
type Part = "day" | "time" | "repeat" | "kind";
type Props = {
  event: CalendarEvent; decks: Deck[]; onClose: () => void; onSave: (event: CalendarEvent) => void;
  isNew?: boolean;
  /** The time was chosen by clicking it, so a title with only a day keeps it. */
  timePicked?: boolean;
  /** Set when this is one day taken from a repeating event. */
  oneDay?: boolean;
};

export function EventForm({ event, decks, isNew, timePicked, oneDay, onClose, onSave }: Props) {
  const [own, setOwn] = useState(event);
  const [untitled, setUntitled] = useState(false);
  const [asTyped, setAsTyped] = useState(false);
  const [chosen, setChosen] = useState<Part[]>([]);

  // "Anatomy quiz Friday 3pm" fills in the fields, but never one that was set by hand.
  const found = isNew && !asTyped ? readQuick(own.title, dayKey(), minuteNow()) : undefined;
  const e = { ...own }, free = (part: Part) => !chosen.includes(part);
  if (found?.kind && free("kind")) e.kind = found.kind;
  if (found?.repeat && free("repeat")) e.repeat = found.repeat;
  if (found?.day && free("day")) e.day = e.endDay = found.day;
  if (free("time")) {
    if (found?.start && found.end) { e.start = found.start; e.end = found.end; }
    else if (found?.day && !timePicked) e.start = e.end = "";
  }
  const title = (found?.title ?? own.title).trim(), shortened = title !== own.title.trim();

  function set(change: Partial<CalendarEvent>, part?: Part) {
    setOwn((now) => ({ ...now, ...change }));
    if (part) setChosen((now) => [...now, part]);
  }
  const allDay = !e.start, repeats = e.repeat !== "none";
  // A deck deleted since then can't be chosen again.
  const deckId = decks.some((d) => d.id === e.deckId) ? e.deckId : "";

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (!title) { setUntitled(true); ev.currentTarget.querySelector<HTMLElement>("#event-title")?.focus(); return; }
    onSave({ ...e, title, deckId, note: e.note.trim(), endDay: allDay && !repeats ? e.endDay : e.day, until: repeats ? e.until : "", skipped: repeats ? e.skipped : [] });
  }

  return (
    <Dialog title={isNew ? "New Event" : oneDay ? "Edit This Day" : "Edit Event"} kind="sheet" onClose={onClose}>
      <form className="event-form" onSubmit={submit} noValidate>
        <label className="field" htmlFor="event-title">Title</label>
        <input id="event-title" type="text" autoComplete="off" maxLength={120} placeholder={isNew ? "Anatomy quiz Friday 3pm" : undefined} value={own.title} aria-invalid={untitled} aria-describedby="event-title-hint"
          onChange={(ev) => { set({ title: ev.target.value }); setUntitled(false); if (!ev.target.value) setAsTyped(false); }} />
        <div id="event-title-hint" className="title-hint">
          {untitled ? <p className="error" role="alert">Give it a title.</p>
            : shortened ? <><p className="muted small">{title ? `Saves as “${title}”` : "Add a title too"}</p><button type="button" className="text-button small" onClick={() => setAsTyped(true)}>Keep as Typed</button></>
            : isNew && !own.title && <p className="muted small">Add a day and time here and they fill in below.</p>}
        </div>

        <fieldset className="kinds"><legend className="field">Type</legend>{KINDS.map((k) => (
          <label key={k.value} className={`kind-${k.value}`}><input type="radio" name="kind" checked={e.kind === k.value} onChange={() => set({ kind: k.value }, "kind")} /><i />{k.label}</label>
        ))}</fieldset>

        <div className="event-pair">
          <DatePicker heading label={allDay && !repeats ? "First day" : "Day"} value={e.day} onChange={(day) => set({ day, endDay: e.endDay < day ? day : e.endDay, until: e.until && e.until < day ? "" : e.until }, "day")} />
          {allDay && !repeats && <DatePicker heading label="Last day" min={e.day} value={e.endDay} onChange={(endDay) => set({ day: e.day, endDay }, "day")} />}
        </div>
        <label className="all-day"><input type="checkbox" checked={allDay} onChange={(ev) => set(ev.target.checked ? { start: "", end: "" } : { start: "09:00", end: "10:00" }, "time")} />All day</label>
        {!allDay && <div className="event-pair">
          <Select label="Starts" options={times(0, 1425, e.start)} value={e.start} onChange={(start) => set({ start, end: clock(Math.min(1440, minutes(start) + minutes(e.end) - minutes(e.start))) }, "time")} />
          <Select label="Ends" options={times(minutes(e.start) + 15, 1440, e.end)} value={e.end} onChange={(end) => set({ start: e.start, end }, "time")} />
        </div>}
        {!oneDay && <div className="event-pair">
          <Select label="Repeat" options={REPEATS} value={e.repeat} onChange={(repeat) => set({ repeat: repeat as Repeat }, "repeat")} />
          {repeats && <DatePicker heading label="Until" none="No end date" min={e.day} value={e.until} onChange={(until) => set({ until })} />}
        </div>}
        {decks.length > 0 && <Select label="Deck to study (optional)" options={[{ value: "", label: "None" }, ...decks.map((d) => ({ value: d.id, label: d.name }))]} value={deckId} onChange={(id) => set({ deckId: id })} />}
        {e.kind === "exam" && decks.length > 0 && <p className="muted small">{deckId ? "Its questions get spread over the days before the exam." : "Pick a deck to get a study plan for this exam."}</p>}
        <label className="field" htmlFor="event-note">Notes (optional)</label>
        <textarea id="event-note" className="short" value={e.note} onChange={(ev) => set({ note: ev.target.value })} />
        {oneDay ? <p className="muted small">Only {dayText(event.day, { weekday: "long", month: "long", day: "numeric" })} changes. The other days stay the same.</p>
          : !isNew && event.repeat !== "none" && <p className="muted small">Changes apply to every day it repeats on.</p>}
        <div className="dialog-actions">
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
}
