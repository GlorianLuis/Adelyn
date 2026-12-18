/** "end" is a moment on the clock, so a refresh or a slow tab can't make the timer drift. Lengths are in milliseconds. */
export type Timer = { status: "idle" | "running" | "paused" | "done"; length: number; end: number; left: number };

export const LONGEST = 10 * 60 * 60_000;
export const FIRST: Timer = { status: "idle", length: 25 * 60_000, end: 0, left: 0 };

export const started = (length: number, now: number): Timer => ({ status: "running", length, end: now + length, left: length });
export const paused = (t: Timer, now: number): Timer => ({ ...t, status: "paused", left: Math.max(0, t.end - now) });
export const resumed = (t: Timer, now: number): Timer => ({ ...t, status: "running", end: now + t.left });
export const stopped = (t: Timer): Timer => ({ ...t, status: "idle", left: 0 });
/** Gives more time to a timer that is running or paused. */
export function extended(t: Timer, more: number, now: number): Timer {
  const left = Math.min(LONGEST, timeLeft(t, now) + more);
  return { ...t, left, end: now + left, length: Math.max(t.length, left) };
}

export const timeLeft = (t: Timer, now: number) => (t.status === "running" ? Math.max(0, t.end - now) : t.status === "paused" ? t.left : 0);

/** Counts down to 0:00 exactly when time is up, such as 24:59 or 1:05:00. */
export function leftText(left: number) {
  const total = Math.ceil(left / 1000), h = Math.floor(total / 3600), m = Math.floor(total / 60) % 60, s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

/** The length typed in, or undefined when it's empty, zero or too long. */
export function typedLength(minutes: string, seconds: string) {
  if (!/^\d{0,3}$/.test(minutes.trim()) || !/^\d{0,2}$/.test(seconds.trim())) return undefined;
  const length = (Number(minutes) * 60 + Number(seconds)) * 1000;
  return length > 0 && length <= LONGEST ? length : undefined;
}

/** A shape check for what the browser had saved. */
export function isTimer(v: unknown): v is Timer {
  const t = v as Timer;
  return !!t && ["idle", "running", "paused", "done"].includes(t.status) && [t.length, t.end, t.left].every((n) => Number.isFinite(n) && n >= 0) && t.length > 0 && t.length <= LONGEST;
}
