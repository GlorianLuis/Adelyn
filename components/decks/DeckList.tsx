import { mistakes } from "@/lib/decks/review";
import type { State } from "@/lib/decks/store";
import { Buddy, Icon } from "../shared/icons";
import { ExamLink } from "../exam/ExamScreen";
import { SubjectGroups } from "../subjects/SubjectGroups";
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
      <a href="#/mistakes"><Icon name="mistakes" size={26} /><span>Mistakes</span>{wrong > 0 && <b>{wrong}</b>}</a>
      <a href="#/progress"><Icon name="progress" size={26} /><span>Progress</span></a>
      <ExamLink />
    </div>
    <ExamPlans state={state} />
    <SubjectGroups state={state} />
    </DeckSearch>
  </>;
}
