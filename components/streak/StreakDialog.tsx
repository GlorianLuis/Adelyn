"use client";
import { useEffect, useRef, useState } from "react";
import { answeredToday, count, dayKey, niceDay, streakLength, type State } from "@/lib/decks/store";
import { EARN_EVERY, MOST_FREEZES, streakOf } from "@/lib/streak/streak";
import { Dialog } from "../shared/Dialog";
import { Icon } from "../shared/icons";
import "./styles/streak-dialog.css";

const MONTHS_BACK = 2;
const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** The last few months, oldest first. Blanks line the 1st up with its weekday. */
function months() {
  const now = new Date();
  return Array.from({ length: MONTHS_BACK + 1 }, (_, i) => {
    const first = new Date(now.getFullYear(), now.getMonth() - MONTHS_BACK + i, 1);
    const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return {
      name: first.toLocaleDateString("en-US", { month: "long" }),
      blanks: first.getDay(),
      days: Array.from({ length }, (_, d) => new Date(first.getFullYear(), first.getMonth(), d + 1).toLocaleDateString("en-CA")),
    };
  });
}

export function StreakDialog({ state, study, onClose }: { state: State; study: string; onClose: () => void }) {
  const calendar = useRef<HTMLDivElement>(null);
  const [shared, setShared] = useState("");
  const n = streakLength(state), goal = state.profile.goal, today = dayKey();
  const reached = state.streakDays.includes(today);
  const { frozen, freezes } = streakOf(state.streakDays, state.today);
  const left = Math.max(1, goal - answeredToday(state));
  const share = reached ? 1 : Math.min(1, answeredToday(state) / goal);

  // Opens on the current month, with the older ones above it.
  useEffect(() => {
    const box = calendar.current, now = box?.querySelector<HTMLElement>(".month:last-child");
    if (box && now) box.scrollTop = now.offsetTop - box.offsetTop;
  }, []);

  async function shareStreak() {
    const text = n ? `I’m on a ${n}-day study streak!` : "I’m starting a study streak today!";
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setShared("Copied to Clipboard"); }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShared("Sharing Didn’t Work");
    }
  }

  return (
    <Dialog title="Streak" kind="sheet" wide onClose={onClose}>
      <p className="streak-title">{n ? <><b>{n}</b>{n === 1 ? "day streak" : "days in a row"}</> : <>Start your<b>Streak</b></>}</p>
      <div className="streak-today">
        <span className="ring">
          <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">
            <circle cx="32" cy="32" r="28" /><circle className="ring-done" cx="32" cy="32" r="28" pathLength="1" strokeDasharray={`${share} 1`} opacity={share ? 1 : 0} />
          </svg>
          <Icon name="flame" size={30} />
        </span>
        <div><strong>{reached ? "Today is done" : count(left, n ? "more question" : "question")}</strong>
          <p className="muted small">{reached ? "Come back tomorrow to keep it going." : n ? "to keep your streak today" : "to start your streak"}</p></div>
      </div>
      <p className="streak-freeze small"><Icon name="snow" size={20} /><span><strong>{freezes ? `${count(freezes, "streak freeze")} ready.` : "No streak freezes right now."}</strong> One covers a day you miss. You get one for every {EARN_EVERY} days in a row, up to {MOST_FREEZES}.</span></p>
      <div className="week-names" aria-hidden="true">{WEEKDAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="calendar" ref={calendar} tabIndex={0} role="group" aria-label="Streak calendar">
        {months().map((m) => (
          <section className="month" key={m.days[0]}><h3>{m.name}</h3>
            <ul>{m.days.map((day, i) => {
              const on = state.streakDays.includes(day), saved = frozen.includes(day);
              return <li key={day} style={i ? undefined : { gridColumnStart: m.blanks + 1 }} aria-label={`${niceDay(day)}${on ? ", goal reached" : saved ? ", saved by a freeze" : ""}`}
                className={`${on ? "on" : saved ? "saved" : ""} ${day === today ? "today" : day > today ? "ahead" : ""}`}><span>{saved ? <Icon name="snow" size={18} /> : i + 1}</span></li>;
            })}</ul>
          </section>
        ))}
      </div>
      <div className="streak-actions">
        <button className="secondary" onClick={shareStreak}><span role="status">{shared || "Share Streak"}</span></button>
        <a className="primary" href={study} onClick={onClose}>{study === "#/add" ? "Add Lesson" : reached ? "Study More" : n ? "Keep Streak" : "Start Streak"}</a>
      </div>
    </Dialog>
  );
}
