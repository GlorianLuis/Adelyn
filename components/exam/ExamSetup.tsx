"use client";
import { useState } from "react";
import { count, niceDay, type State } from "@/lib/decks/store";
import { secondsText } from "@/lib/exam/exam";
import { startExam } from "@/lib/exam/store";
import { groupDecks } from "@/lib/subjects/subjects";
import { Buddy } from "../shared/icons";
import { Segments } from "../shared/Segments";
import "./styles/exam-setup.css";

const SIZES = [{ value: 10, label: "10" }, { value: 20, label: "20" }, { value: 40, label: "40" }, { value: 0, label: "All" }];
const TIMES = [{ value: 30, label: "30 sec" }, { value: 60, label: "1 min" }, { value: 120, label: "2 min" }, { value: 0, label: "No Limit" }];

/** Chooses what the exam covers, how long it is, and shows the past ones. */
export function ExamSetup({ state }: { state: State }) {
  const { decks, exams } = state, groups = groupDecks(decks);
  const [left, setLeft] = useState<string[]>([]); // Decks taken out. New ones are in from the start.
  const [size, setSize] = useState(20);
  const [each, setEach] = useState(60);
  const [error, setError] = useState("");
  const chosen = decks.filter((d) => !left.includes(d.id)), total = chosen.reduce((n, d) => n + d.questions.length, 0);
  const length = size ? Math.min(size, total) : total;
  const put = (ids: string[], on: boolean) => { setLeft(on ? left.filter((id) => !ids.includes(id)) : [...new Set([...left, ...ids])]); setError(""); };

  if (!decks.length) return (
    <div className="decks-empty">
      <Buddy mood="sleeping" size={200} />
      <h1>No decks to test yet</h1>
      <p className="muted">Add a lesson first, then take a mock exam on it.</p>
      <a className="primary" href="#/add">Add Lesson</a>
    </div>
  );
  return <>
    <h1>Mock Exam</h1>
    <p className="muted">Like the real thing: you see what was right only after you finish.</p>
    <fieldset className="exam-cover"><legend className="field">What it covers</legend>
      {groups.map((g) => {
        const ids = g.decks.map((d) => d.id), on = ids.filter((id) => !left.includes(id)).length;
        return (
          <div key={g.name}>
            {groups.length > 1 && <label className="exam-subject"><input type="checkbox" checked={on === ids.length} ref={(box) => { if (box) box.indeterminate = on > 0 && on < ids.length; }} onChange={(e) => put(ids, e.target.checked)} /><strong>{g.name || "Other Decks"}</strong></label>}
            {g.decks.map((d) => <label key={d.id} className={groups.length > 1 ? "inside" : ""}><input type="checkbox" checked={!left.includes(d.id)} onChange={(e) => put([d.id], e.target.checked)} /><span>{d.name}</span><span className="muted small">{count(d.questions.length, "question")}</span></label>)}
          </div>
        );
      })}
    </fieldset>
    <p className="error" role="alert">{error}</p>
    <div className="exam-choices">
      <Segments label="Questions" showLabel options={SIZES} value={size} onChange={setSize} />
      <Segments label="Time for each question" showLabel options={TIMES} value={each} onChange={setEach} />
    </div>
    <div className="exam-start">
      <p aria-live="polite">{!total ? "No decks chosen." : `${count(length, "question")}${each ? ` in ${secondsText(length * each)}` : ", no time limit"}`}</p>
      <button className="primary" onClick={() => { if (!total) return setError("Choose at least one deck."); startExam(chosen, size, each); scrollTo(0, 0); }}>Start Exam</button>
    </div>
    {exams.length > 0 && <section className="sessions glass">
      <h2>Past Exams</h2>
      <ul>{[...exams].sort((a, b) => b.when.localeCompare(a.when) || b.id.localeCompare(a.id)).slice(0, 20).map((e) => (
        <li key={e.id}><span>{niceDay(e.when)}<small className="muted">{e.decks.length > 2 ? count(e.decks.length, "deck") : e.decks.join(" and ")}, {secondsText(e.seconds)}</small></span><strong>{Math.round((e.right / e.of) * 100)}% ({e.right}/{e.of})</strong></li>
      ))}</ul>
    </section>}
  </>;
}
