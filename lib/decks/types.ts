import type { CalendarEvent, CalendarView } from "../calendar/types.ts";
import type { ExamResult } from "../exam/exam.ts";
import type { Log } from "./log.ts";
import type { Question } from "../quiz/types.ts";

export type Session = { id: string; when: string; right: number; of: number };
/** A question in a deck. "changedAt" lets the newest edit win when devices sync. */
export type Card = Question & { id: string; changedAt: number };
/** How well a question is known: a higher box means a longer wait until "due". */
export type Review = {
  box: number; due: string; at: number;
  /** The day it was first answered. Missing on answers from before exam plans. */
  since?: string;
  /** Right answers still needed before it leaves the mistakes list. */
  left?: number;
};
/** An unfinished session: the questions picked, and the answers so far. */
export type Progress = { ids: string[]; right: boolean[] };
export type Deck = {
  id: string; name: string; nameAt: number; color: string; createdAt: number;
  questions: Card[];
  /** Ids of deleted questions, so another device does not bring them back. */
  removed: string[];
  review: Record<string, Review>;
  sessions: Session[];
  progress?: Progress; progressAt: number;
  /** Set when the lesson text was kept. The text itself is in lib/lesson/saved. */
  lesson?: boolean;
  /** Such as "Anatomy". Empty when it was taken off. */
  subject?: string; subjectAt?: number;
};
export type FontSize = "default" | "large" | "larger";

/** Everything shared between devices. */
export type Shared = {
  decks: Deck[];
  /** Ids of deleted decks, so another device does not bring them back. */
  deleted: string[];
  profile: { name: string; goal: number; changedAt: number };
  streakDays: string[];
  today: string;
  /** Questions answered today, counted per device so the totals can be added up. */
  answered: Record<string, number>;
  readNotices: string[];
  log: Log;
  /** The day each milestone was celebrated, by id. */
  milestones: Record<string, string>;
  /** Finished mock exams. */
  exams: ExamResult[];
  events: CalendarEvent[];
  /** Ids of deleted events, so another device does not bring them back. */
  removedEvents: string[];
};
/** These stay on the device: a phone and a computer can differ. */
export type Settings = { sounds: boolean; haptics: boolean; dark: boolean; quiet: boolean; reminders: boolean; font: FontSize; calendar: CalendarView; /** Questions in a round. 0 means all of them. */ round: number; /** Subjects that are folded away in My Decks. */ folded: string[] };
export type State = Shared & { settings: Settings };
