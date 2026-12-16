"use client";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { dayKey, newSessionId, niceDay, recordAnswer, saveCard, type Card, type Deck, type Run } from "@/lib/decks/store";
import { dueCards, nextDue, resumable } from "@/lib/decks/review";
import { isRight } from "@/lib/quiz/grade";
import { react } from "@/lib/settings/feedback";
import { LessonDialog } from "../lesson/LessonDialog";
import { Buddy } from "../shared/icons";
import { Feedback } from "./Feedback";
import "./styles/study.css";

const shuffle = <T,>(list: T[]) => list.map((v) => [Math.random(), v] as const).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** "all" practices the whole deck. Otherwise only missed, due and new questions come up. */
export function Quiz({ deck, all }: { deck: Deck; all: boolean }) {
  // Kept here, not read from the deck, so a sync in the middle of a quiz can't change it.
  const [cards] = useState(() => new Map(deck.questions.map((c) => [c.id, c])));
  const [run, setRun] = useState<Run>(() => ({
    ...(resumable(deck) ?? { ids: (all ? shuffle(deck.questions) : dueCards(deck, dayKey())).map((c) => c.id), right: [] }),
    sessionId: newSessionId(),
  }));
  if (!run.ids.length) return <CaughtUp deck={deck} />;
  const card = cards.get(run.ids[run.right.length])!;
  return <Ask key={run.right.length} deck={deck} card={card} run={run} onNext={(right) => {
    if (right.length < run.ids.length) { setRun({ ...run, right }); scrollTo(0, 0); } else location.hash = `#/results/${deck.id}`;
  }} />;
}

function CaughtUp({ deck }: { deck: Deck }) {
  const next = nextDue(deck);
  return (
    <div className="results glass">
      <Buddy mood="dancing" size={200} />
      <h1>You’re all caught up</h1>
      {next && <p className="muted">Next review of {deck.name}: {niceDay(next)}.</p>}
      {deck.questions.length > 0 && <a className="primary" href={`#/study/${deck.id}/all`}>Practice All</a>}
      <a className="text-button" href="#/">Back to My Decks</a>
    </div>
  );
}

function Ask({ deck, card: q, run, onNext }: { deck: Deck; card: Card; run: Run; onNext: (right: boolean[]) => void }) {
  const step = run.right.length, total = run.ids.length;
  const [before] = useState(() => deck.review[q.id]);
  const [options] = useState(() => shuffle([q.answer, ...q.wrong]));
  const [given, setGiven] = useState<string>();
  const [overruled, setOverruled] = useState(false);
  const [ripple, setRipple] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const check = (value: string) => (q.kind === "choice" ? value === q.answer : isRight(q, value));
  const done = given !== undefined;
  const right = done && (overruled || check(given));
  const save = (ok: boolean, again = false) => recordAnswer(deck.id, { ...run, right: [...run.right, ok] }, before, again);

  function answer(value: string) {
    if (done) return;
    const ok = check(value);
    setGiven(value);
    save(ok);
    react(step + 1 === total ? "done" : ok ? "right" : "wrong");
  }
  function overrule() {
    setOverruled(true);
    save(true, true);
    const latest = deck.questions.find((c) => c.id === q.id);
    if (latest) saveCard(deck.id, { ...latest, accepted: [...latest.accepted, given!] });
  }
  function pick(e: MouseEvent<HTMLButtonElement>, value: string) {
    const box = e.currentTarget.getBoundingClientRect();
    setRipple(e.detail ? { x: e.clientX - box.left, y: e.clientY - box.top } : { x: box.width / 2, y: box.height / 2 });
    answer(value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const value = input.current?.value.trim() ?? "";
    if (value) {
      setError("");
      // Puts a phone's keyboard away, so the result isn't hidden behind it.
      input.current?.blur();
      return answer(value);
    }
    setError("Type an answer first.");
    input.current?.focus();
  }

  // 1 to 4 pick an answer, and Enter goes on after it, so a quiz needs no mouse
  // (ark, 2026-12-16). Typing goes to the answer box even after a click elsewhere
  // took the focus away. Shortcuts like Ctrl+1 are left alone. Holding Enter doesn't
  // skip ahead, and a focused button or open pop-up keeps its own Enter.
  const next = () => onNext([...run.right, right]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (q.kind === "choice" && /^[1-9]$/.test(e.key)) return list.current?.querySelectorAll("button")[Number(e.key) - 1]?.click();
      if (e.target instanceof Element && e.target.closest("a, input:not([readonly]), button:not(:disabled)")) return;
      // Focusing now, while the key is still going down, lets its letter land in the box.
      if (q.kind === "typed" && !done && e.key.length === 1) return input.current?.focus();
      if (!done || e.key !== "Enter") return;
      e.preventDefault();
      next();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  return (
    <div className={`quiz enter ${done ? "done" : ""}`}>
      <div className="quiz-top"><a className="text-button" href="#/">Save and Exit</a><span className="muted">{step + 1} of {total}</span></div>
      <div className="bar"><i style={{ transform: `scaleX(${(step + (done ? 1 : 0)) / total})` }} /></div>
      <h1>{q.question}</h1>
      {q.kind === "choice" ? (
        <div className="answers" ref={list}>{options.map((o, i) => (
          <button key={o} disabled={done} aria-keyshortcuts={String(i + 1)} onClick={(e) => pick(e, o)} className={`answer glass ${done && o === q.answer ? "right" : done && o === given ? "wrong" : ""}`}>
            <kbd aria-hidden="true">{i + 1}</kbd>
            <span>{o}</span>
            {done && (o === q.answer ? <strong>Correct</strong> : o === given && <strong>Your pick</strong>)}
            {o === given && <i className="ripple" style={{ left: ripple.x, top: ripple.y }} />}
          </button>
        ))}</div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label className="field" htmlFor="typed">Your answer</label>
          <input id="typed" ref={input} type="text" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} placeholder="Type it here" readOnly={done} aria-invalid={!!error} aria-describedby="typed-error" />
          <p id="typed-error" className="error" role="alert">{error}</p>
          {!done && <div className="quiz-action"><button className="primary">Check Answer</button></div>}
        </form>
      )}
      <div className="quiz-result" aria-live="polite">{done && (
        <Feedback question={q} right={right} overruled={overruled}>
          <div className="quiz-action">
            <button className="primary" onClick={next}>{step + 1 < total ? "Next Question" : "See Results"}</button>
            {deck.lesson && <button className="text-button" onClick={() => setReading(true)}>See in Lesson</button>}
            {q.kind === "typed" && !right && <button className="text-button" onClick={overrule}>I Was Right</button>}
          </div>
        </Feedback>
      )}</div>
      {reading && <LessonDialog deck={deck} quote={q.quote} onClose={() => setReading(false)} />}
    </div>
  );
}
