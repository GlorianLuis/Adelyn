import { count, dueCount, type Deck } from "@/lib/decks/store";
import type { Plan } from "@/lib/decks/plan";
import { Buddy } from "../shared/icons";
import "./styles/study.css";

export function Results({ deck, name, plan }: { deck: Deck; name: string; plan?: Plan }) {
  const last = deck.sessions[0];
  if (!last) return <a className="text-button" href="#/">Back to My Decks</a>;
  const share = last.right / last.of, due = plan ? plan.today : dueCount(deck);
  // A short round can leave questions that haven't come up yet.
  const fresh = plan ? plan.fresh > 0 : deck.questions.some((q) => !deck.review[q.id]);
  return (
    <div className="results glass">
      <Buddy mood={share >= 0.6 ? "dancing" : "pout"} size={220} />
      <h1>{share === 1 ? `You got them all, ${name}!` : share >= 0.6 ? `Nice work, ${name}!` : "Good try. Another round will help."}</h1>
      <p className="score">{last.right}/{last.of}</p>
      <p className="muted">{!due ? plan ? `That’s today’s part for ${plan.event.title}.` : `Saved to ${deck.name}.`
        : fresh ? `${count(due, "question")} left ${plan ? "for today" : `in ${deck.name}`}.` : `${count(due, "question")} in ${deck.name} to go over again.`}</p>
      {due ? <a className="primary" href={`#/study/${deck.id}${plan ? "/plan" : ""}`}>{fresh ? "Keep Going" : "Review Again"}</a> : <a className="primary" href={`#/study/${deck.id}/all`}>Practice All</a>}
      <a className="text-button" href="#/">Back to My Decks</a>
    </div>
  );
}
