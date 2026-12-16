import type { Deck } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import "./styles/study.css";

export function Results({ deck, name }: { deck: Deck; name: string }) {
  const last = deck.sessions[0];
  if (!last) return <a className="text-button" href="#/">Back to My Decks</a>;
  const share = last.right / last.of;
  return (
    <div className="results glass">
      <Buddy mood={share >= 0.6 ? "dancing" : "pout"} size={220} />
      <h1>{share === 1 ? `You got them all, ${name}!` : share >= 0.6 ? `Nice work, ${name}!` : "Good try. Another round will help."}</h1>
      <p className="score">{last.right}/{last.of}</p>
      <p className="muted">Saved to {deck.name}.</p>
      <a className="primary" href={`#/study/${deck.id}`}>Practice Again</a>
      <a className="text-button" href="#/">Back to My Decks</a>
    </div>
  );
}
