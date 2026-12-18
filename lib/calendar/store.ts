import { update } from "../decks/store";
import type { CalendarEvent } from "./types";

/** Adds an event, or replaces the one with the same id. */
export const saveEvent = (event: CalendarEvent) => update((s) => ({ events: [...s.events.filter((e) => e.id !== event.id), { ...event, changedAt: Date.now() }] }));
export const deleteEvent = (id: string) => update((s) => ({ events: s.events.filter((e) => e.id !== id), removedEvents: [...s.removedEvents, id] }));
/** Takes one day out of a repeating event. */
export const skipDay = (event: CalendarEvent, day: string) => saveEvent({ ...event, skipped: [...event.skipped, day] });
