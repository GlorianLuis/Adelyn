import { update } from "../decks/store";
import type { CalendarEvent } from "./types";

/** Adds or replaces some events and removes others, in one save. */
function change(put: CalendarEvent[], remove: string[] = []) {
  const gone = new Set([...put.map((e) => e.id), ...remove]), changedAt = Date.now();
  return update((s) => ({
    events: [...s.events.filter((e) => !gone.has(e.id)), ...put.map((e) => ({ ...e, changedAt }))],
    removedEvents: [...s.removedEvents, ...remove],
  }));
}

/** Adds an event, or replaces the one with the same id. */
export const saveEvent = (event: CalendarEvent) => change([event]);
export const deleteEvent = (id: string) => change([], [id]);
/** Brings a deleted event back. Other devices remember the old id as deleted, so it gets a new one. */
export const bringBack = (event: CalendarEvent) => change([{ ...event, id: crypto.randomUUID() }]);

const without = (series: CalendarEvent, day: string) => ({ ...series, skipped: [...series.skipped, day] });
/** Takes one day out of a repeating event. */
export const skipDay = (series: CalendarEvent, day: string) => change([without(series, day)]);
/** Puts an event of its own in place of one day of a repeating event. */
export const replaceDay = (series: CalendarEvent, day: string, event: CalendarEvent) => change([without(series, day), event]);
export const undoReplaceDay = (series: CalendarEvent, event: CalendarEvent) => change([series], [event.id]);
