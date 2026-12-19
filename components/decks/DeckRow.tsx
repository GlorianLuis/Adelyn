import { planOf, toStudy } from "@/lib/decks/plan";
import { resumable } from "@/lib/decks/review";
import { bestScore, count, niceDay, type Deck, type State } from "@/lib/decks/store";
import "./styles/decks.css";

/** One deck in My Decks, with what there is to do in it. */
export function DeckRow({ deck: d, state }: { deck: Deck; state: State }) {
  const last = d.sessions[0], resume = resumable(d), due = toStudy(state, d), planned = !!planOf(state, d.id);
  return (
    <li><a className="deck glass" href={`#/deck/${d.id}`}>
      <i style={{ background: d.color }} />
      <div>
        <h2>{d.name}</h2>
        <p className="muted">{count(d.questions.length, "question")}</p>
        <p className="muted small">{resume ? `${resume.right.length} of ${resume.ids.length} answered` : last ? `Last studied: ${niceDay(last.when)}` : "Not studied yet"}</p>
      </div>
      <strong>{resume ? "Resume" : planned ? (due ? `${due} Today` : "Done Today") : !last ? "New" : due ? `${due} to Study` : `Best ${Math.round(bestScore(d) * 100)}%`}</strong>
    </a></li>
  );
}
