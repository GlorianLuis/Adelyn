import { count, dueCount, type Deck } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import "./styles/study.css";

export function Results({ deck, name }: { deck: Deck; name: string }) {
  const last = deck.sessions[0];
  if (!last) return <a className="text-button" href="#/">Back to My Decks</a>;
  const share = last.right / last.of, due = dueCount(deck);
  return (
    <div className="results glass">
      <Buddy mood={share >= 0.6 ? "dancing" : "pout"} size={220} />
      <h1>{share === 1 ? `You got them all, ${name}!` : share >= 0.6 ? `Nice work, ${name}!` : "Good try. Another round will help."}</h1>
      <p className="score">{last.right}/{last.of}</p>
      <p className="muted">{due ? `${count(due, "question")} in ${deck.name} to go over again.` : `Saved to ${deck.name}.`}</p>
      {due ? <a className="primary" href={`#/study/${deck.id}`}>Review Again</a> : <a className="primary" href={`#/study/${deck.id}/all`}>Practice All</a>}
      <a className="text-button" href="#/">Back to My Decks</a>
    </div>
  );
}
