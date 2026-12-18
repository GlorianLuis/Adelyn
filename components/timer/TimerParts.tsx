"use client";
import { useEffect } from "react";
import { startTimer, stopTimer, useTimer } from "@/lib/timer/store";
import { leftText } from "@/lib/timer/timer";
import { Icon } from "../shared/icons";
import "./styles/timer.css";

// These are apart from the shell, so a tick only redraws the few numbers here.

/** Opens the timer and shows the time left: in the sidebar, or in the phone's top bar. */
export function TimerButton({ chip = false, onClick }: { chip?: boolean; onClick: () => void }) {
  const { status, left } = useTimer();
  const time = status === "done" ? "0:00" : status === "idle" ? "" : leftText(left);
  return (
    <button className={chip ? "chip glass" : "nav"} aria-haspopup="dialog" aria-label={`Timer${time && `, ${time} left`}${status === "paused" ? ", paused" : ""}`} onClick={onClick}>
      <Icon name="timer" size={chip ? 26 : 28} />{!chip && <span>Timer</span>}{time && <b className={`timer-left ${status}`}>{time}</b>}
    </button>
  );
}

/** Says time is up on any screen. It isn't a pop-up, so it never interrupts an answer (ark asked for the timer, 2026-12-18). */
export function TimerAlert({ hidden }: { hidden: boolean }) {
  const { status, left, length, end, ringing } = useTimer();
  const done = status === "done";

  // The browser tab shows the time too.
  useEffect(() => {
    if (status === "idle") return;
    const name = "Adelyn";
    document.title = `${done ? "Time’s up" : leftText(left)} · ${name}`;
    return () => { document.title = name; };
  }, [status, done, left]);
  useEffect(() => {
    if (!done) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") stopTimer(); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [done]);

  if (!done || hidden) return null;
  const late = Date.now() - end > 60_000;
  return (
    <div className="timer-alert" role="alert">
      <Icon name="timer" size={28} />
      <span><strong>Time’s up</strong><small>{late ? `Ended at ${new Date(end).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : `${leftText(length)} timer`}</small></span>
      <button className="text-button" onClick={() => startTimer(length)}>Start Again</button>
      <button className="primary" onClick={stopTimer}>{ringing ? "Stop" : "Close"}</button>
    </div>
  );
}
