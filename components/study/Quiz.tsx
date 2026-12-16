"use client";
import { useRef, useState, type FormEvent, type MouseEvent } from "react";
import { recordAnswers, type Deck } from "@/lib/decks/store";
import { isRight } from "@/lib/quiz/grade";
import { react } from "@/lib/settings/feedback";
import { Buddy } from "../shared/icons";
import "./styles/study.css";

export function Quiz({ deck }: { deck: Deck }) {
  // Kept here, not read from the deck, so a sync in the middle of a quiz can't move you.
  const [answers, setAnswers] = useState(deck.progress ?? []);
  return <Ask key={answers.length} deck={deck} before={answers} onNext={(now) => {
    if (now.length < deck.questions.length) { setAnswers(now); scrollTo(0, 0); } else location.hash = `#/results/${deck.id}`;
  }} />;
}

const shuffle = (list: string[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

function Ask({ deck, before, onNext }: { deck: Deck; before: boolean[]; onNext: (answers: boolean[]) => void }) {
  const step = before.length;
  const q = deck.questions[step];
  const total = deck.questions.length;
  const [options] = useState(() => shuffle([q.answer, ...q.wrong]));
  const [given, setGiven] = useState<string>();
  const [ripple, setRipple] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const check = (value: string) => (q.kind === "choice" ? value === q.answer : isRight(q, value));
  const done = given !== undefined;
  const right = done && check(given);

  function answer(value: string) {
    if (done) return;
    const ok = check(value);
    setGiven(value);
    recordAnswers(deck.id, [...before, ok]);
    react(step + 1 === total ? "done" : ok ? "right" : "wrong");
  }
  function pick(e: MouseEvent<HTMLButtonElement>, value: string) {
    const box = e.currentTarget.getBoundingClientRect();
    setRipple(e.detail ? { x: e.clientX - box.left, y: e.clientY - box.top } : { x: box.width / 2, y: box.height / 2 });
    answer(value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = input.current?.value.trim() ?? "";
    if (value) { setError(""); return answer(value); }
    setError("Type an answer first.");
    input.current?.focus();
  }

  return (
    <div className="quiz enter">
      <div className="quiz-top"><a className="text-button" href="#/">Save and Exit</a><span className="muted">{step + 1} of {total}</span></div>
      <div className="bar"><i style={{ transform: `scaleX(${(step + (done ? 1 : 0)) / total})` }} /></div>
      <h1>{q.question}</h1>
      {q.kind === "choice" ? (
        <div className="answers">{options.map((o) => (
          <button key={o} disabled={done} onClick={(e) => pick(e, o)} className={`answer glass ${done && o === q.answer ? "right" : done && o === given ? "wrong" : ""}`}>
            <span>{o}</span>
            {done && (o === q.answer ? <strong>Correct</strong> : o === given && <strong>Your pick</strong>)}
            {o === given && <i className="ripple" style={{ left: ripple.x, top: ripple.y }} />}
          </button>
        ))}</div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className="field" htmlFor="typed">Your answer</label>
          <input id="typed" ref={input} type="text" autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Type it here" readOnly={done} aria-invalid={!!error} aria-describedby="typed-error" />
          <p id="typed-error" className="error" role="alert">{error}</p>
          {!done && <div className="quiz-action"><button className="primary">Check Answer</button></div>}
        </form>
      )}
      <div aria-live="polite">{done && (
        <div className="feedback">
          <div className="verdict"><Buddy mood={right ? "impressed" : "pout"} size={88} /><strong className={right ? "good" : "bad"}>{right ? "Correct!" : `Not quite. The answer is ${q.answer}.`}</strong></div>
          <p className="muted small">From your lesson</p>
          <blockquote>{q.quote}</blockquote>
          <div className="quiz-action"><button className="primary" onClick={() => onNext([...before, right])}>{step + 1 < total ? "Next Question" : "See Results"}</button></div>
        </div>
      )}</div>
    </div>
  );
}
