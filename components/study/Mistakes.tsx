import { count, type Deck } from "@/lib/decks/store";
import { mistakes, timesLeft } from "@/lib/decks/review";
import { Buddy, Icon } from "../shared/icons";
import "./styles/mistakes.css";

/** Every missed question in one place, until it's been answered right enough times (ark, 2026-12-19). */
export function Mistakes({ decks }: { decks: Deck[] }) {
  const groups = decks.map((deck) => ({ deck, cards: mistakes(deck) })).filter((g) => g.cards.length);
  const total = groups.reduce((n, g) => n + g.cards.length, 0);
  if (!total) return (
    <div className="decks-empty">
      <Buddy mood="dancing" size={200} />
      <h1>No mistakes to fix</h1>
      <p className="muted">Questions you miss in a quiz show up here.</p>
      <a className="primary" href="#/">Back to My Decks</a>
    </div>
  );
  return <>
    <div className="decks-head mistakes-head">
      <div><h1>Mistakes</h1><p className="muted">{count(total, "question")}. Each one leaves after two right answers.</p></div>
      <a className="primary" href="#/practice">Practice These</a>
    </div>
    {groups.map(({ deck, cards }) => (
      <section key={deck.id} className="mistakes glass">
        <div className="mistakes-deck"><h2>{deck.name}</h2>{groups.length > 1 && <a className="text-button" href={`#/practice/${deck.id}`}>Practice {cards.length}</a>}</div>
        <ul>{cards.map((c) => (
          <li key={c.id}><details>
            <summary><span><strong>{c.question}</strong><span className="muted small">{count(timesLeft(deck.review[c.id]), "more right answer")} to go</span></span><Icon name="down" size={20} /></summary>
            <p><strong>{c.answer}</strong></p>
            <blockquote>{c.quote}</blockquote>
          </details></li>
        ))}</ul>
      </section>
    ))}
  </>;
}
