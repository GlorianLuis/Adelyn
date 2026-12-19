import { useSyncExternalStore } from "react";
import { addFocus } from "../decks/store";
import { chime, ring, wakeSound } from "../settings/feedback";
import { extended, FIRST, isTimer, paused, resumed, started, startedFocus, stopped, studied, timeLeft, turned, type Timer } from "./timer";

const KEY = "adelyn-timer";
/** A timer that ended longer ago than this, such as while the laptop slept, shows its message without beeping. */
const TOO_LATE = 60_000;

/** How long the message about a change between study and break stays up. */
const NEWS = 8000;

/** The timer plus what's on screen: "left" to the second, if it's beeping, and if it just changed between study and break. */
export type TimerView = Timer & { ringing: boolean; changed: boolean };

let timer: Timer | null = null;
let view: TimerView = { ...FIRST, ringing: false, changed: false };
let changedAt = 0;
let kept = true;
let stopRing: (() => void) | undefined;
let ticking = false;
const listeners = new Set<() => void>();

function read(): Timer {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (isTimer(saved)) return saved;
  } catch { /* Unreadable storage: start fresh. */ }
  return FIRST;
}

function show() {
  const left = Math.ceil(timeLeft(timer!, Date.now()) / 1000) * 1000, ringing = !!stopRing, changed = timer!.status === "running" && Date.now() - changedAt < NEWS;
  if (view.status === timer!.status && view.left === left && view.length === timer!.length && view.end === timer!.end && view.ringing === ringing && view.changed === changed) return;
  view = { ...timer!, left, ringing, changed };
  listeners.forEach((run) => run());
}

// Browsers slow a hidden tab's own timers down to once a minute. A worker keeps its pace.
let worker: Worker | undefined;
let fallback: ReturnType<typeof setInterval> | undefined;
function tick(on: boolean) {
  if (on === ticking) return;
  ticking = on;
  try {
    worker ??= new Worker(URL.createObjectURL(new Blob(["let t;onmessage=e=>{clearInterval(t);if(e.data)t=setInterval(()=>postMessage(0),200)}"], { type: "text/javascript" })));
    worker.onmessage = check;
    worker.postMessage(on);
  } catch {
    clearInterval(fallback);
    if (on) fallback = setInterval(check, 200);
  }
}

function silence() { stopRing?.(); stopRing = undefined; }

function set(next: Timer) {
  timer = next;
  try { localStorage.setItem(KEY, JSON.stringify(next)); kept = true; } catch { kept = false; /* It still runs until the page closes. */ }
  follow();
}

/** Matches the ticking and the beeping to the timer. */
function follow() {
  if (timer!.status !== "done") silence();
  tick(timer!.status === "running");
  show();
}

function check() {
  const now = Date.now();
  if (timer?.status !== "running") return;
  if (now < timer.end) return show();
  // With two tabs open, only the first one to get here beeps and counts the time.
  const other = read();
  if (kept && (other.status !== timer.status || other.end !== timer.end)) { timer = other; return follow(); }
  credit(timer.end);
  const late = now - timer.end >= TOO_LATE;
  if (timer.focus && !late) { chime(); changedAt = now; return set(turned(timer, now)); }
  if (!late) {
    const stop = ring(() => { if (stopRing === stop) { stopRing = undefined; show(); } });
    stopRing = stop;
  }
  set({ ...timer, status: "done", left: 0 });
}

/** Adds the study time of this part to today. */
function credit(until: number) {
  const time = studied(timer!, until);
  if (time >= 1000) addFocus(time / 1000);
}

function load() {
  if (timer) return;
  timer = read();
  addEventListener("storage", (e) => { if (e.key === KEY) { timer = read(); follow(); } });
  document.addEventListener("visibilitychange", check);
  follow();
  check();
}

function subscribe(run: () => void) {
  load();
  listeners.add(run);
  return () => { listeners.delete(run); };
}
export const useTimer = () => useSyncExternalStore(subscribe, () => view, () => view);

/** Browsers only allow sound after a tap or key press, so starting also gets the beep ready. */
export function startTimer(length: number) { wakeSound(); silence(); set(started(length, Date.now())); }
export const pauseTimer = () => set(paused(timer!, Date.now()));
export function resumeTimer() { wakeSound(); set(resumed(timer!, Date.now())); }
export const addTime = (more: number) => set(extended(timer!, more, Date.now()));
export function stopTimer() { credit(Date.now()); set(stopped(timer!)); }

export function startFocus(work: number, rest: number) { wakeSound(); silence(); changedAt = 0; set(startedFocus(work, rest, Date.now())); }
/** Ends this part early and goes on to the next one. */
export function skipPart() { wakeSound(); credit(Date.now()); changedAt = 0; set(turned(timer!, Date.now())); }
export function startAgain() { if (timer!.focus) startFocus(timer!.focus.work, timer!.focus.rest); else startTimer(timer!.length); }
export function hideChange() { changedAt = 0; show(); }
