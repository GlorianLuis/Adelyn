"use client";
import { useState } from "react";
import { count, type State } from "@/lib/decks/store";
import { durationText } from "@/lib/decks/log";
import { lastDays, rankDecks, scores, sum } from "@/lib/progress/stats";
import { Segments } from "../shared/Segments";
import { Select } from "../shared/Select";
import { Buddy } from "../shared/icons";
import { Milestones } from "./Milestones";
import { DayBars, ScoreLine, shortDay } from "./Charts";
import "./styles/progress.css";

const PARTS = [["known", "Known"], ["learning", "Learning"], ["missed", "Missed"], ["fresh", "New"]] as const;
type Shown = "n" | "focus";

/** Which decks are strong or weak, and how scores and study time change (ark, 2026-12-19). */
export function ProgressScreen({ state }: { state: State }) {
  const [deckId, setDeckId] = useState("");
  const [shown, setShown] = useState<Shown>("n");
  const [table, setTable] = useState(false);
  const { decks, today } = state;
  const days = lastDays(state, today, 14), week = sum(days.slice(7)), before = sum(days.slice(0, 7));
  if (!decks.length || (!days.some((d) => d.n || d.focus) && !decks.some((d) => d.sessions.length))) return (
    <div className="decks-empty">
      <Buddy mood="sleeping" size={200} />
      <h1>Nothing to show yet</h1>
      <p className="muted">Finish a quiz and your progress shows up here.</p>
      <a className="primary" href={decks.length ? `#/study/${decks[0].id}` : "#/add"}>{decks.length ? "Study" : "Add Lesson"}</a>
    </div>
  );

  const points = scores(decks.filter((d) => !deckId || d.id === deckId));
  const bars = days.map((d) => ({ day: d.day, value: shown === "n" ? d.n : Math.round(d.focus / 60) }));
  const say = (value: number) => (shown === "n" ? count(value, "question") : durationText(value * 60));
  const percent = (d: typeof week) => (d.n ? `${Math.round((d.right / d.n) * 100)}%` : "None yet");

  return <>
    <h1>Progress</h1>
    <p className="muted">Your last 7 days.</p>
    <section className="figures">
      <div><p>Questions answered</p><strong>{week.n.toLocaleString("en-US")}</strong><p className="small muted">{before.n.toLocaleString("en-US")} the week before</p></div>
      <div><p>Answered right</p><strong>{percent(week)}</strong><p className="small muted">{before.n ? `${percent(before)} the week before` : "No answers the week before"}</p></div>
      <div><p>Focus time</p><strong>{durationText(week.focus)}</strong><p className="small muted">{durationText(before.focus)} the week before</p></div>
    </section>

    <section className="progress-part glass">
      <h2>Your Decks</h2>
      <p className="muted small">The ones that need the most work come first. A question counts as known once it’s right on two different days without a hint or a guess.</p>
      <ul className="legend">{PARTS.map(([key, name]) => <li key={key}><i className={`part-${key}`} />{name}</li>)}</ul>
      <ul className="deck-stats">{rankDecks(decks).map((s) => (
        <li key={s.deck.id}><a href={`#/deck/${s.deck.id}`}>
          <span><strong>{s.deck.name}</strong><span>{Math.round(s.share * 100)}% known</span></span>
          <span className="parts" aria-hidden="true">{PARTS.map(([key]) => s[key] > 0 && <i key={key} className={`part-${key}`} style={{ flexGrow: s[key] }} />)}</span>
          <span className="small muted">{PARTS.filter(([key]) => s[key]).map(([key, name]) => `${s[key]} ${name.toLowerCase()}`).join(", ")}</span>
        </a></li>
      ))}</ul>
    </section>

    <Milestones state={state} />

    <section className="progress-part glass">
      <h2>Scores Over Time</h2>
      <p className="muted small">Your score for each day you finished a quiz.</p>
      {decks.length > 1 && <Select label="Deck" options={[{ value: "", label: "All decks" }, ...decks.map((d) => ({ value: d.id, label: d.name }))]} value={deckId} onChange={setDeckId} />}
      {points.length < 2 ? <p className="progress-none muted">{points.length ? `One day so far: ${points[0].percent}% on ${shortDay(points[0].day)}. A second day starts the line.` : "No finished quizzes here yet."}</p>
        : <ScoreLine key={deckId} points={points} />}
      {table && points.length > 0 && <table>
        <thead><tr><th>Day</th><th>Right</th><th>Score</th></tr></thead>
        <tbody>{[...points].reverse().map((p) => <tr key={p.day}><td>{shortDay(p.day)}</td><td>{p.right} of {p.of}</td><td>{p.percent}%</td></tr>)}</tbody>
      </table>}
    </section>

    <section className="progress-part glass">
      <h2>Last 14 Days</h2>
      <Segments label="What to show" options={[{ value: "n", label: "Questions" }, { value: "focus", label: "Focus Minutes" }]} value={shown} onChange={setShown} />
      {bars.some((b) => b.value) ? <DayBars key={shown} label={shown === "n" ? "Questions each day" : "Focus minutes each day"} days={bars} text={say} />
        : <p className="progress-none muted">{shown === "n" ? "No questions answered in these days." : "No focus time yet. Open Timer and choose Focus to start."}</p>}
      {table && <table>
        <thead><tr><th>Day</th><th>Questions</th><th>Right</th><th>Focus</th></tr></thead>
        <tbody>{[...days].reverse().map((d) => <tr key={d.day}><td>{shortDay(d.day)}</td><td>{d.n}</td><td>{d.right}</td><td>{durationText(d.focus)}</td></tr>)}</tbody>
      </table>}
    </section>
    <button className="text-button" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Hide Tables" : "Show as Tables"}</button>
  </>;
}
