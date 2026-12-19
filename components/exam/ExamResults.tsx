"use client";
import type { State } from "@/lib/decks/store";
import { grade, isItemRight, secondsText, type Exam } from "@/lib/exam/exam";
import { closeExam, markRight } from "@/lib/exam/store";
import { Buddy } from "../shared/icons";
import { CardRow } from "../study/CardRow";
import "../study/styles/study.css";
import "./styles/exam-results.css";

/** The score, each deck's part of it, and every question that was missed. */
export function ExamResults({ exam, state }: { exam: Exam; state: State }) {
  const { right, of, decks } = grade(exam), share = right / of;
  const name = (id: string) => state.decks.find((d) => d.id === id)?.name ?? "A deleted deck";
  const missed = exam.items.map((item, i) => ({ ...item, i, given: exam.given[i].trim() })).filter(({ i }) => !isItemRight(exam, i));
  const tried = missed.filter((m) => m.given).length;

  return <>
    <div className="results glass">
      <Buddy mood={share >= 0.6 ? "dancing" : "pout"} size={176} />
      <h1>{share === 1 ? `A perfect exam, ${state.profile.name}!` : share >= 0.6 ? `Nice work, ${state.profile.name}!` : "Good practice. Now you know what to go over."}</h1>
      <p className="score">{Math.round(share * 100)}%</p>
      <p className="muted">{right} of {of} right in {secondsText(exam.done!.seconds)}.</p>
      {tried > 0 ? <a className="primary" href="#/practice">Practice Mistakes</a> : <button className="primary" onClick={closeExam}>New Exam</button>}
      {tried > 0 && <button className="text-button" onClick={closeExam}>New Exam</button>}
    </div>
    {decks.size > 1 && <section className="exam-part glass">
      <h2>By Deck</h2>
      <ul className="exam-decks">{[...decks].sort(([, a], [, b]) => a.right / a.of - b.right / b.of).map(([id, d]) => <li key={id}><span>{name(id)}</span><strong>{d.right}/{d.of}</strong></li>)}</ul>
    </section>}
    {missed.length > 0 && <section className="exam-part glass">
      <h2>To Go Over</h2>
      <p className="muted small">Wrong answers are in Mistakes now. Ones you left empty aren’t.</p>
      <ul className="exam-missed">{missed.map(({ card, i, given }) => (
        <li key={card.id}><CardRow card={card} note={given ? `You answered “${given}”` : "Not answered"}>
          {card.kind === "typed" && given && <button className="text-button" onClick={() => markRight(i)}>I Was Right</button>}
        </CardRow></li>
      ))}</ul>
    </section>}
  </>;
}
