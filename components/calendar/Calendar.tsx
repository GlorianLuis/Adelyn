"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import { clock, days, daysBetween, dayText, firstOfMonth, moved, otherMonth, weekStart } from "@/lib/calendar/calendar";
import { saveEvent } from "@/lib/calendar/store";
import type { CalendarEvent, CalendarView } from "@/lib/calendar/types";
import { addDays } from "@/lib/decks/review";
import { setSetting, type State } from "@/lib/decks/store";
import { DatePicker } from "../shared/DatePicker";
import { Icon } from "../shared/icons";
import type { Actions } from "./DayItems";
import { EventDetails } from "./EventDetails";
import { EventForm } from "./EventForm";
import { MonthView } from "./MonthView";
import { ScheduleView } from "./ScheduleView";
import { TimeView } from "./TimeView";
import "./styles/calendar.css";
import "./styles/events.css";

const PHONE = "(max-width: 760px)";
const onWidth = (run: () => void) => { const m = matchMedia(PHONE); m.addEventListener("change", run); return () => m.removeEventListener("change", run); };
const VIEWS: CalendarView[] = ["month", "week", "day", "schedule"];
const FULL = "This browser is out of space, so that won’t be kept.";

function weekTitle(week: string[], year: boolean) {
  const first = week[0], last = week[week.length - 1], same = first.slice(0, 7) === last.slice(0, 7), month = "short" as const;
  return `${dayText(first, { month, day: "numeric" })} – ${same ? Number(last.slice(8)) : dayText(last, { month, day: "numeric" })}${year ? `, ${last.slice(0, 4)}` : ""}`;
}

/** Classes, exams and study time, with the days questions come back for review (ark, 2026-12-18). "open" is a day from the address. */
export function Calendar({ state, open, onMessage }: { state: State; open: string; onMessage: (text: string) => void }) {
  const phone = useSyncExternalStore(onWidth, () => matchMedia(PHONE).matches, () => false);
  const linked = /^\d{4}-\d\d-\d\d$/.test(open) && !Number.isNaN(Date.parse(open));
  const [date, setDate] = useState(linked ? open : state.today);
  const [view, showView] = useState<CalendarView>(linked ? (phone ? "month" : "day") : state.settings.calendar);
  const [dialog, setDialog] = useState<{ mode: "new" | "edit" | "details"; event: CalendarEvent; day: string }>();
  const dragged = useRef<{ event: CalendarEvent; day: string; grabbedAt: number }>(null);
  const week = phone ? days(date, 3) : days(weekStart(date), 7);
  const close = () => setDialog(undefined);

  function step(by: 1 | -1) {
    if (view === "day" || view === "week") return setDate(addDays(date, by * (view === "day" ? 1 : week.length)));
    const month = otherMonth(date, by);
    setDate(month === firstOfMonth(state.today) ? state.today : month);
  }
  function create(day: string, start?: number) {
    const time = start === undefined ? { start: "", end: "" } : { start: clock(start), end: clock(Math.min(1440, start + 60)) };
    setDialog({ mode: "new", day, event: { id: crypto.randomUUID(), title: "", kind: "study", note: "", day, endDay: day, ...time, repeat: "none", until: "", skipped: [], deckId: "", changedAt: 0 } });
  }
  const actions: Actions = {
    onOpen: (event, day) => setDialog({ mode: "details", event, day }),
    onNew: create,
    // On a phone, the month lists the chosen day right below it.
    onDay: (day) => { setDate(day); if (!phone || view !== "month") showView("day"); },
    onDrag: (event, day, grabbedAt) => { dragged.current = { event, day, grabbedAt }; },
    onDrop: (day, start) => {
      const from = dragged.current;
      dragged.current = null;
      if (!from) return;
      const next = moved(from.event, daysBetween(from.day, day), start?.(from.grabbedAt));
      if (next.day === from.event.day && next.start === from.event.start) return;
      onMessage(saveEvent(next) ? `Moved to ${dayText(next.day, { weekday: "long", month: "long", day: "numeric" })}.` : FULL);
    },
  };

  const title = view === "day" ? dayText(date, { weekday: "short", month: "short", day: "numeric", year: phone ? undefined : "numeric" })
    : view === "week" ? weekTitle(week, !phone) : dayText(date, { month: phone ? "short" : "long", year: "numeric" });
  const unit = view === "day" ? "day" : view === "week" ? (phone ? "3 days" : "week") : "month";
  const nextHour = () => Math.min(1380, (new Date().getHours() + 1) * 60);

  return (
    <>
      <div className={`planner view-${view}`}>
        <div className="calendar-head">
          <h1><DatePicker className="calendar-title" label={`${title}, go to a date`} value={date} onChange={setDate}>{title}</DatePicker></h1>
          <div className="calendar-move">
            <button aria-label={`Previous ${unit}`} onClick={() => step(-1)}><Icon name="prev" size={20} /></button>
            <button className="today" onClick={() => setDate(state.today)}>Today</button>
            <button aria-label={`Next ${unit}`} onClick={() => step(1)}><Icon name="next" size={20} /></button>
          </div>
          <div className="calendar-views" role="group" aria-label="View">{VIEWS.map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => { showView(v); setSetting({ calendar: v }); }}>{v === "week" && phone ? "3 Days" : v[0].toUpperCase() + v.slice(1)}</button>
          ))}</div>
          {!phone && <button className="primary" onClick={() => create(date, nextHour())}>New Event</button>}
        </div>
        {view === "month" ? <MonthView state={state} date={date} phone={phone} actions={actions} />
          : view === "schedule" ? <ScheduleView key={date} state={state} date={date} actions={actions} />
          : <TimeView key={view} state={state} days={view === "day" ? [date] : week} actions={actions} />}
        {dialog?.mode === "details" && <EventDetails event={dialog.event} day={dialog.day} deck={state.decks.find((d) => d.id === dialog.event.deckId)} onEdit={() => setDialog({ ...dialog, mode: "edit" })} onClose={close} />}
        {dialog && dialog.mode !== "details" && <EventForm key={dialog.event.id} event={dialog.event} isNew={dialog.mode === "new"} decks={state.decks} onClose={close}
          onSaved={(saved) => { close(); if (!saved) onMessage(FULL); }} />}
      </div>
      {phone && <button className="calendar-add" aria-label="New event" onClick={() => create(date, nextHour())}><Icon name="plus" size={28} /></button>}
    </>
  );
}
