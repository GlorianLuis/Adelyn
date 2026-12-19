"use client";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { saveCard, type Card, type Deck } from "@/lib/decks/store";
import { shuffle } from "@/lib/decks/review";
import type { Review } from "@/lib/decks/types";
import { isRight } from "@/lib/quiz/grade";
import { hintFor } from "@/lib/quiz/hint";
import { react } from "@/lib/settings/feedback";
import { LessonDialog } from "../lesson/LessonDialog";
import { Icon } from "../shared/icons";
import { ExplainDialog } from "./ExplainDialog";
import { Feedback } from "./Feedback";
import "./styles/study.css";

type Props = {
  deck: Deck; card: Card; step: number; total: number; exit: string;
  /** "before" is the review from before this question, "again" replaces the answer just saved, and "shaky" was a guess or used a hint. */
  onSave: (right: boolean, before: Review | undefined, again: boolean, shaky: boolean) => void;
  onNext: (right: boolean) => void;
};

/** One question, from asking it to showing why. */
export function Ask({ deck, card: q, step, total, exit, onSave, onNext }: Props) {
  const [before] = useState(() => deck.review[q.id]);
  const [options] = useState(() => shuffle([q.answer, ...q.wrong]));
  const [hint] = useState(() => hintFor(q));
  const [hinted, setHinted] = useState(false);
  const [guessing, setGuessing] = useState(false);
  const [given, setGiven] = useState<string>();
  const [overruled, setOverruled] = useState(false);
  const [ripple, setRipple] = useState({ x: 0, y: 0 });
  const [error, setError] = useState("");
  const [open, setOpen] = useState<"lesson" | "explain">();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const check = (value: string) => (q.kind === "choice" ? value === q.answer : isRight(q, value));
  const done = given !== undefined;
  const shaky = hinted || guessing;
  const right = done && (overruled || check(given));

  function answer(value: string) {
    if (done) return;
    const ok = check(value);
    setGiven(value);
    onSave(ok, before, false, shaky);
    react(step + 1 === total ? "done" : ok ? "right" : "wrong");
  }
  function overrule() {
    setOverruled(true);
    onSave(true, before, true, shaky);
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

  // H and G work the two buttons under the choices.
  // 1 to 4 pick an answer, and Enter goes on after it, so a quiz needs no mouse
  // (ark, 2026-12-16). Typing goes to the answer box even after a click elsewhere
  // took the focus away. Shortcuts like Ctrl+1 are left alone. Holding Enter doesn't
  // skip ahead, and a focused button or open pop-up keeps its own Enter.
  const next = () => onNext(right);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (q.kind === "choice" && /^[1-9]$/.test(e.key)) return list.current?.querySelectorAll("button")[Number(e.key) - 1]?.click();
      if (q.kind === "choice" && !done && /^[hg]$/i.test(e.key)) return e.key.toLowerCase() === "g" ? setGuessing(!guessing) : hint && setHinted(true);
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
  // Closing a pop-up gives the focus back to the button that opened it. Enter should go on instead.
  function close() {
    setOpen(undefined);
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  return (
    <div className={`quiz enter ${done ? "done" : ""}`}>
      <div className="quiz-top"><a className="text-button" href={exit}>Save and Exit</a><span className="muted">{step + 1} of {total}</span></div>
      <div className="bar"><i style={{ transform: `scaleX(${(step + (done ? 1 : 0)) / total})` }} /></div>
      <h1>{q.question}</h1>
      {q.kind === "choice" ? (
        <div className="answers" ref={list}>{options.map((o, i) => (
          <button key={o} disabled={done || (hinted && !!hint?.cut.includes(o))} aria-keyshortcuts={String(i + 1)} onClick={(e) => pick(e, o)} className={`answer glass ${done && o === q.answer ? "right" : done && o === given ? "wrong" : hinted && hint?.cut.includes(o) ? "cut" : ""}`}>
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
      {/* Saying "just guessing" is up to them, so a sure answer takes no extra tap. Pressing these keeps the focus in the answer box. */}
      {!done && <div className="quiz-help" onMouseDown={(e) => e.preventDefault()}>
        {hinted ? <p role="status">{hint!.text}</p> : hint && <button className="text-button" aria-keyshortcuts={q.kind === "choice" ? "h" : undefined} onClick={() => setHinted(true)}>Show a Hint</button>}
        <button className="quiz-guess" aria-pressed={guessing} aria-keyshortcuts={q.kind === "choice" ? "g" : undefined} onClick={() => setGuessing(!guessing)}>{guessing && <Icon name="check" size={18} />}Just Guessing</button>
      </div>}
      <div className="quiz-result" aria-live="polite">{done && (
        <Feedback question={q} right={right} overruled={overruled} shaky={shaky}>
          <div className="quiz-action">
            <button className="primary" onClick={next}>{step + 1 < total ? "Next Question" : "See Results"}</button>
            {!right && <button className="text-button" onClick={() => setOpen("explain")}>Explain This</button>}
            {deck.lesson && <button className="text-button" onClick={() => setOpen("lesson")}>See in Lesson</button>}
            {q.kind === "typed" && !right && <button className="text-button" onClick={overrule}>I Was Right</button>}
          </div>
        </Feedback>
      )}</div>
      {open === "lesson" && <LessonDialog deck={deck} quote={q.quote} onClose={close} />}
      {open === "explain" && <ExplainDialog deck={deck} card={q} given={given!} onClose={close} />}
    </div>
  );
}
