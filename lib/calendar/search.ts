import { addDays } from "../decks/review.ts";
import { KINDS, occursOn } from "./calendar.ts";
import type { CalendarEvent } from "./types.ts";

export const simple = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[’‘]/g, "'").toLowerCase();
// Long enough to reach the next turn of a yearly event, even from a leap day.
const FAR = 400;

/** The next day an event is on, or its last day when it's over. Undefined when every day was taken out. */
export function nearestDay(e: CalendarEvent, today: string) {
  const from = e.day > today ? e.day : today;
  for (let i = 0; i < FAR; i++) if (occursOn(e, addDays(from, i))) return addDays(from, i);
  // A one-time event opens on its first day.
  if (e.repeat === "none") return e.day;
  const last = e.until && e.until < today ? e.until : today;
  for (let i = 0; i < FAR; i++) if (occursOn(e, addDays(last, -i))) return addDays(last, -i);
}

/** Events with every word in the title, notes or type. Coming ones first, then the most recent past ones. */
export function searchEvents(events: CalendarEvent[], query: string, today: string) {
  const words = simple(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const found: { event: CalendarEvent; day: string }[] = [];
  for (const event of events) {
    const text = simple(`${event.title} ${event.note} ${KINDS.find((k) => k.value === event.kind)?.label ?? ""}`);
    if (!words.every((w) => text.includes(w))) continue;
    const day = nearestDay(event, today);
    if (day) found.push({ event, day });
  }
  const past = (day: string) => day < today;
  return found.sort((a, b) => Number(past(a.day)) - Number(past(b.day)) || (past(a.day) ? b.day.localeCompare(a.day) : a.day.localeCompare(b.day)) || a.event.start.localeCompare(b.event.start));
}
