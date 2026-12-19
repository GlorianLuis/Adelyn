import { planOf, toStudy } from "@/lib/decks/plan";
import { mistakes, resumable } from "@/lib/decks/review";
import { bestScore, count, niceDay, type State } from "@/lib/decks/store";
import { Buddy, Icon } from "../shared/icons";
import { DeckSearch } from "./DeckSearch";
import { ExamPlans } from "./ExamPlans";
import "./styles/decks.css";

export function DeckList({ state, checking }: { state: State; checking: boolean }) {
  const { decks } = state;
  if (!decks.length && checking) return <div className="decks-empty" role="status"><Buddy mood="impressed" size={168} /><h1>Getting your decks</h1></div>;
  if (!decks.length) return (
    <div className="decks-empty">
      <Buddy mood="sleeping" size={200} />
      <h1>No decks yet</h1>
      <p className="muted">Add a lesson and it becomes your first quiz.</p>
      <a className="primary" href="#/add">Add Lesson</a>
    </div>
  );
  const wrong = decks.reduce((n, d) => n + mistakes(d).length, 0);
  return <>
    <div className="decks-head"><h1>My Decks</h1><a className="secondary" href="#/add">Add Lesson</a></div>
    <DeckSearch decks={decks}>
    <div className="deck-links">
      <a href="#/mistakes"><Icon name="mistakes" size={26} />Mistakes{wrong > 0 && <b>{wrong}</b>}</a>
      <a href="#/progress"><Icon name="progress" size={26} />Progress</a>
    </div>
    <ExamPlans state={state} />
    <ul className="decks">{decks.map((d) => {
      const last = d.sessions[0], resume = resumable(d), due = toStudy(state, d), planned = !!planOf(state, d.id);
      return (
        <li key={d.id}><a className="deck glass" href={`#/deck/${d.id}`}>
          <i style={{ background: d.color }} />
          <div>
            <h2>{d.name}</h2>
            <p className="muted">{count(d.questions.length, "question")}</p>
            <p className="muted small">{resume ? `${resume.right.length} of ${resume.ids.length} answered` : last ? `Last studied: ${niceDay(last.when)}` : "Not studied yet"}</p>
          </div>
          <strong>{resume ? "Resume" : planned ? (due ? `${due} Today` : "Done Today") : !last ? "New" : due ? `${due} to Study` : `Best ${Math.round(bestScore(d) * 100)}%`}</strong>
        </a></li>
      );
    })}</ul>
    </DeckSearch>
  </>;
}
