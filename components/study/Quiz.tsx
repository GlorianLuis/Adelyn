"use client";
import { useState } from "react";
import { count, dueCount, getState, newSessionId, niceDay, recordAnswer, type Deck, type Run } from "@/lib/decks/store";
import { planCards, untilText, type Plan } from "@/lib/decks/plan";
import { dueCards, nextDue, oneRound, resumable, shuffle } from "@/lib/decks/review";
import { Buddy } from "../shared/icons";
import { Ask } from "./Ask";
import "./styles/study.css";

/** "all" practices the whole deck, and "plan" is today's part before an exam. Otherwise missed, due and new questions come up. */
export type Mode = "all" | "plan" | "due";

function pickCards(deck: Deck, mode: Mode, plan: Plan | undefined) {
  const { today, settings: { round } } = getState();
  if (mode === "all") return shuffle(oneRound(deck, round));
  const cards = mode === "plan" && plan ? planCards(deck, plan, today) : dueCards(deck, today);
  return round ? cards.slice(0, round) : cards;
}

export function Quiz({ deck, mode, plan }: { deck: Deck; mode: Mode; plan?: Plan }) {
  // Kept here, not read from the deck, so a sync in the middle of a quiz can't change it.
  const [cards] = useState(() => new Map(deck.questions.map((c) => [c.id, c])));
  const [run, setRun] = useState<Run>(() => ({
    ...(resumable(deck) ?? { ids: pickCards(deck, mode, plan).map((c) => c.id), right: [] }),
    sessionId: newSessionId(),
  }));
  if (!run.ids.length) return <CaughtUp deck={deck} plan={mode === "plan" ? plan : undefined} />;
  const step = run.right.length;
  return <Ask key={step} deck={deck} card={cards.get(run.ids[step])!} step={step} total={run.ids.length} exit="#/"
    onSave={(ok, before, again, shaky) => recordAnswer(deck.id, { ...run, right: [...run.right, ok] }, before, again, shaky)}
    onNext={(ok) => {
      const right = [...run.right, ok];
      if (right.length < run.ids.length) { setRun({ ...run, right }); scrollTo(0, 0); } else location.hash = `#/results/${deck.id}`;
    }} />;
}

function CaughtUp({ deck, plan }: { deck: Deck; plan?: Plan }) {
  const next = nextDue(deck), ahead = plan ? dueCount(deck) : 0;
  return (
    <div className="results glass">
      <Buddy mood="dancing" size={200} />
      <h1>{plan ? "Today’s part is done" : "You’re all caught up"}</h1>
      {plan ? <p className="muted">{plan.event.title} is {untilText(plan.day, getState().today)}.{ahead > 0 && ` ${count(ahead, "question")} left to start.`}</p>
        : next && <p className="muted">Next review of {deck.name}: {niceDay(next)}.</p>}
      {ahead > 0 ? <a className="primary" href={`#/study/${deck.id}`}>Study Ahead</a>
        : deck.questions.length > 0 && <a className="primary" href={`#/study/${deck.id}/all`}>Practice All</a>}
      <a className="text-button" href="#/">Back to My Decks</a>
    </div>
  );
}
