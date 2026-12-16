import { bestScore, count, niceDay, type Deck } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import "./styles/decks.css";

export function DeckList({ decks, checking }: { decks: Deck[]; checking: boolean }) {
  if (!decks.length && checking) return <div className="decks-empty" role="status"><Buddy mood="impressed" size={168} /><h1>Getting your decks</h1></div>;
  if (!decks.length) return (
    <div className="decks-empty">
      <Buddy mood="sleeping" size={200} />
      <h1>No decks yet</h1>
      <p className="muted">Add a lesson and it becomes your first quiz.</p>
      <a className="primary" href="#/add">Add Lesson</a>
    </div>
  );
  return <>
    <div className="decks-head"><h1>My Decks</h1><a className="secondary" href="#/add">Add Lesson</a></div>
    <ul className="decks">{decks.map((d) => {
      const last = d.sessions[0];
      return (
        <li key={d.id}><a className="deck glass" href={`#/deck/${d.id}`}>
          <i style={{ background: d.color }} />
          <div>
            <h2>{d.name}</h2>
            <p className="muted">{count(d.questions.length, "question")}</p>
            <p className="muted small">{d.progress ? `${d.progress.length} answered so far` : last ? `Last studied: ${niceDay(last.when)}` : "Not studied yet"}</p>
          </div>
          <strong>{d.progress ? "Resume" : last ? `Best ${Math.round(bestScore(d) * 100)}%` : "New"}</strong>
        </a></li>
      );
    })}</ul>
  </>;
}
