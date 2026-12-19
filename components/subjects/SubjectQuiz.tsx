"use client";
import { useState } from "react";
import { toStudy } from "@/lib/decks/plan";
import { count, getState, newSessionId, recordPractice, type State } from "@/lib/decks/store";
import { decksIn, pickMixed } from "@/lib/subjects/subjects";
import { Buddy } from "../shared/icons";
import { MixedRun } from "../study/MixedRun";
import "../study/styles/study.css";

type Props = { state: State; subject: string; all: boolean };

/** One quiz from every deck in a subject (ark, 2026-12-19). "all" also brings up what isn't due. */
export function SubjectQuiz(props: Props) {
  const [round, setRound] = useState(0);
  return <Round key={round} {...props} onAgain={() => setRound(round + 1)} />;
}

function Round({ state, subject, all, onAgain }: Props & { onAgain: () => void }) {
  const [list] = useState(() => pickMixed(getState(), decksIn(getState().decks, subject), all));
  const [sessionId] = useState(newSessionId);
  const decks = decksIn(state.decks, subject), due = decks.reduce((n, d) => n + toStudy(state, d), 0);

  return (
    <MixedRun list={list} decks={state.decks} exit="#/" onSave={({ deck, card }, right, before, again, shaky) => {
      // Each deck keeps its own part of the score, so its page and Progress stay true.
      const own = right.filter((_, i) => list[i].deck.id === deck.id);
      recordPractice(deck.id, card.id, right[right.length - 1], before, again, shaky, { id: sessionId, when: state.today, right: own.filter(Boolean).length, of: own.length });
    }}>{(right) => {
      const score = right.filter(Boolean).length, good = score >= right.length * 0.6;
      return (
        <div className="results glass">
          <Buddy mood={good ? "dancing" : "pout"} size={200} />
          <h1>{!right.length ? `${subject} is all caught up` : score === right.length ? `You got them all, ${state.profile.name}!` : good ? `Nice work, ${state.profile.name}!` : "Good try. Another round will help."}</h1>
          {right.length > 0 && <p className="score">{score}/{right.length}</p>}
          <p className="muted">{due ? `${count(due, "question")} left in ${subject}.` : right.length > 0 ? `Saved to ${count(new Set(list.map((m) => m.deck.id)).size, "deck")} in ${subject}.` : "Nothing is due today."}</p>
          {due ? all ? <a className="primary" href={`#/subject/${encodeURIComponent(subject)}`}>Keep Going</a> : <button className="primary" onClick={onAgain}>Keep Going</button>
            : all ? <button className="primary" onClick={onAgain}>Practice Again</button> : <a className="primary" href={`#/subject/${encodeURIComponent(subject)}/all`}>Practice All</a>}
          <a className="text-button" href="#/">Back to My Decks</a>
        </div>
      );
    }}</MixedRun>
  );
}
