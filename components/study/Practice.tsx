"use client";
import { useState } from "react";
import { count, getState, recordPractice, type Deck } from "@/lib/decks/store";
import { mistakes, shuffle, timesLeft } from "@/lib/decks/review";
import { Buddy } from "../shared/icons";
import { Ask } from "./Ask";
import "./styles/study.css";

type Props = { decks: Deck[]; deckId: string };

/** Goes over missed questions, from one deck or all of them together. */
export function Practice(props: Props) {
  const [round, setRound] = useState(0);
  return <Round key={round} {...props} onAgain={() => setRound(round + 1)} />;
}

function Round({ decks, deckId, onAgain }: Props & { onAgain: () => void }) {
  const chosen = (d: Deck) => !deckId || d.id === deckId;
  // Chosen once, so a question that gets fixed doesn't vanish in the middle.
  const [list] = useState(() => {
    const all = shuffle(decks.filter(chosen).flatMap((deck) => mistakes(deck).map((card) => ({ deck, card })))), { round } = getState().settings;
    return round ? all.slice(0, round) : all;
  });
  const [right, setRight] = useState<boolean[]>([]);
  const step = right.length, now = list[step];
  if (now) {
    const deck = decks.find((d) => d.id === now.deck.id) ?? now.deck;
    return <Ask key={step} deck={deck} card={now.card} step={step} total={list.length} exit="#/mistakes"
      onSave={(ok, before, again, shaky) => recordPractice(deck.id, now.card.id, ok, before, again, shaky)}
      onNext={(ok) => { setRight([...right, ok]); scrollTo(0, 0); }} />;
  }

  const left = decks.filter(chosen).reduce((n, d) => n + mistakes(d).length, 0);
  const fixed = list.filter(({ deck, card }) => !timesLeft(decks.find((d) => d.id === deck.id)?.review[card.id])).length;
  const score = right.filter(Boolean).length;
  return (
    <div className="results glass">
      <Buddy mood={!left || score >= step * 0.6 ? "dancing" : "pout"} size={200} />
      <h1>{!left ? "No mistakes left" : score === step ? "You got them all!" : score >= step * 0.6 ? "Getting better!" : "Good try. Another round will help."}</h1>
      {step > 0 && <p className="score">{score}/{step}</p>}
      <p className="muted">{fixed > 0 && `${count(fixed, "question")} left your mistakes. `}{left > 0 && `${count(left, "question")} still to fix.`}</p>
      {left > 0 ? <button className="primary" onClick={onAgain}>Practice Again</button> : <a className="primary" href="#/">Back to My Decks</a>}
      {(left > 0 || deckId) && <a className="text-button" href="#/mistakes">Back to Mistakes</a>}
    </div>
  );
}
