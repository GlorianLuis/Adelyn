"use client";
import { useState, type FormEvent } from "react";
import { typedLength } from "@/lib/timer/timer";

const MIN = 60_000;
const PRESETS = [[25, 5], [50, 10], [15, 3]];

/** Study and break lengths. They take turns by themselves until it's ended (ark, 2026-12-19). */
export function SetFocus({ work, rest, onStart }: { work: number; rest: number; onStart: (work: number, rest: number) => void }) {
  const [study, setStudy] = useState(String(Math.round(work / MIN)));
  const [pause, setPause] = useState(String(Math.round(rest / MIN)));
  const [error, setError] = useState("");

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const a = typedLength(study, ""), b = typedLength(pause, "");
    if (a && b) return onStart(a, b);
    setError("Set both to at least 1 minute, and no more than 600.");
    e.currentTarget.querySelector<HTMLElement>(a ? "#focus-break" : "#focus-study")?.focus();
  }
  const box = (id: string, label: string, value: string, change: (v: string) => void) => (
    <label htmlFor={id}>
      <input id={id} type="text" inputMode="numeric" autoComplete="off" maxLength={3} value={value} aria-invalid={!!error && !typedLength(value, "")} aria-describedby="timer-error" onFocus={(e) => e.target.select()}
        onChange={(e) => { change(e.target.value.replace(/\D/g, "")); setError(""); }} />{label}
    </label>
  );
  return (
    <form onSubmit={submit} noValidate>
      <div className="timer-set">{box("focus-study", "Study minutes", study, setStudy)}<span aria-hidden="true">/</span>{box("focus-break", "Break minutes", pause, setPause)}</div>
      <p id="timer-error" className="error" role="alert">{error}</p>
      <div className="timer-presets">{PRESETS.map(([a, b]) => (
        <button key={a} type="button" aria-pressed={Number(study) === a && Number(pause) === b} aria-label={`${a} minutes of study, ${b} of break`} onClick={() => { setStudy(String(a)); setPause(String(b)); setError(""); }}>{a} / {b}</button>
      ))}</div>
      <p className="muted small timer-tip">It beeps and switches by itself until you end it.</p>
      <div className="timer-actions"><button className="primary">Start Focus</button></div>
    </form>
  );
}
