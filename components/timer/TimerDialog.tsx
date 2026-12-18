"use client";
import { useRef, useState, type FormEvent } from "react";
import { setSetting, type State } from "@/lib/decks/store";
import { addTime, pauseTimer, resumeTimer, startTimer, stopTimer, useTimer } from "@/lib/timer/store";
import { leftText, typedLength } from "@/lib/timer/timer";
import { Dialog } from "../shared/Dialog";
import "./styles/timer.css";

const PRESETS = [5, 15, 25, 45];
const AROUND = 2 * Math.PI * 92;

export function TimerDialog({ state, onClose }: { state: State; onClose: () => void }) {
  const timer = useTimer();
  const { sounds, quiet } = state.settings;
  const active = timer.status === "running" || timer.status === "paused";

  return (
    <Dialog title={timer.status === "done" ? "Time’s Up" : "Timer"} kind="sheet" onClose={onClose}>
      {active ? <>
        <div className="timer-face">
          <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="92" /><circle className="timer-ring" cx="100" cy="100" r="92" strokeDasharray={AROUND} strokeDashoffset={AROUND * (1 - timer.left / timer.length)} /></svg>
          <div role="timer"><strong>{leftText(timer.left)}</strong>{timer.status === "paused" && <span className="muted small">Paused</span>}</div>
        </div>
        <div className="timer-actions">
          <button className="text-button" onClick={stopTimer}>Cancel Timer</button>
          <button className="secondary" onClick={() => addTime(60_000)}>Add 1 Minute</button>
          {timer.status === "running" ? <button className="primary" onClick={pauseTimer}>Pause</button> : <button className="primary" onClick={resumeTimer}>Resume</button>}
        </div>
      </> : timer.status === "done" ? (
        <div className="timer-actions">
          <button className="secondary" onClick={() => startTimer(timer.length)}>Start Again</button>
          <button className="primary" onClick={stopTimer}>{timer.ringing ? "Stop" : "Set a New Timer"}</button>
        </div>
      ) : <SetTime length={timer.length} onStart={(length) => { startTimer(length); onClose(); }} />}
      {(!sounds || quiet) && <div className="timer-muted">
        <p className="muted small">{quiet ? "Do not disturb is on" : "Sounds are off"}, so it won’t beep.</p>
        <button className="text-button small" onClick={() => setSetting({ sounds: true, quiet: false })}>Turn Sound On</button>
      </div>}
    </Dialog>
  );
}

function SetTime({ length, onStart }: { length: number; onStart: (length: number) => void }) {
  const [minutes, setMinutes] = useState(String(Math.floor(length / 60_000)));
  const [seconds, setSeconds] = useState(String((length / 1000) % 60).padStart(2, "0"));
  const [error, setError] = useState("");
  const [custom, setCustom] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  const preset = custom ? undefined : PRESETS.find((m) => Number(minutes) === m && !Number(seconds));

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const typed = typedLength(minutes, seconds);
    if (typed) return onStart(typed);
    setError("Set a time from 1 second to 600 minutes.");
    e.currentTarget.querySelector<HTMLElement>("#timer-minutes")?.focus();
  }
  const box = (id: string, label: string, value: string, most: number, change: (v: string) => void) => (
    <label htmlFor={id}>
      <input id={id} ref={id === "timer-minutes" ? first : undefined} type="text" inputMode="numeric" autoComplete="off" maxLength={most} value={value} aria-invalid={!!error} aria-describedby="timer-error" onFocus={(e) => e.target.select()}
        onChange={(e) => { change(e.target.value.replace(/\D/g, "")); setCustom(false); setError(""); }} />{label}
    </label>
  );
  return (
    <form onSubmit={submit} noValidate>
      <div className="timer-set">{box("timer-minutes", "Minutes", minutes, 3, setMinutes)}<span aria-hidden="true">:</span>{box("timer-seconds", "Seconds", seconds, 2, setSeconds)}</div>
      <p id="timer-error" className="error" role="alert">{error}</p>
      <div className="timer-presets">{PRESETS.map((m) => (
        <button key={m} type="button" aria-pressed={preset === m} onClick={() => { setMinutes(String(m)); setSeconds("00"); setCustom(false); setError(""); }}>{m} min</button>
      ))}
        {/* The boxes always took any time, but nothing said so (ark, 2026-12-18). */}
        <button type="button" aria-pressed={!preset} onClick={() => { setCustom(true); first.current?.focus(); first.current?.select(); }}>Custom</button>
      </div>
      <p className="muted small timer-tip">{preset ? "Or type any time in the boxes." : "Type your own minutes and seconds."}</p>
      <div className="timer-actions"><button className="primary">Start</button></div>
    </form>
  );
}
