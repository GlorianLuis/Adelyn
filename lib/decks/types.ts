import type { Question } from "../quiz/types.ts";

export type Session = { id: string; when: string; right: number; of: number };
export type Deck = {
  id: string; name: string; color: string; createdAt: number; questions: Question[]; sessions: Session[];
  /** Answers so far in an unfinished session, and when that last changed. */
  progress?: boolean[]; progressAt: number;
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
};
/** These stay on the device: a phone and a computer can differ. */
export type Settings = { sounds: boolean; music: boolean; haptics: boolean; dark: boolean; quiet: boolean; reminders: boolean; font: FontSize };
export type State = Shared & { settings: Settings };
