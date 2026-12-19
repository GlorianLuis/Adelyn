"use client";
import { useEffect, useRef, useState } from "react";
import { answered, isOver, type Exam } from "@/lib/exam/exam";
import { answerAt, closeExam, finishExam, goTo } from "@/lib/exam/store";
import { leftText } from "@/lib/timer/timer";
import { count } from "@/lib/decks/store";
import { Dialog } from "../shared/Dialog";
import { Icon } from "../shared/icons";
import "../study/styles/study.css";
import "./styles/exam-run.css";

/** Taking the exam. Nothing says what's right until it's finished, and every answer can still be changed (ark, 2026-12-19). */
export function ExamRun({ exam }: { exam: Exam }) {
  const { items, given, at } = exam, { card, options } = items[at];
  const [open, setOpen] = useState<"answers" | "discard">();
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const last = at === items.length - 1, empty = items.length - answered(exam);
  const go = (to: number) => { goTo(to); scrollTo(0, 0); };
  const next = () => (last ? setOpen("answers") : go(at + 1));

  // 1 to 4 choose and Enter goes on, the same as in a quiz.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector("dialog[open]")) return;
      if (card.kind === "choice" && /^[1-9]$/.test(e.key)) return list.current?.querySelectorAll("button")[Number(e.key) - 1]?.click();
      const on = e.target instanceof Element ? e.target : undefined;
      if (e.key === "Enter" && !on?.closest("a, button:not(.answer)")) { e.preventDefault(); return next(); }
      if (on?.closest("a, input, button:not(.answer)")) return;
      if (card.kind === "typed" && e.key.length === 1) input.current?.focus();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });

  return (
    <div className="quiz exam">
      <div className="quiz-top">
        <button className="text-button" aria-haspopup="dialog" onClick={() => setOpen("answers")}>{at + 1} of {items.length}<Icon name="down" size={18} /></button>
        <Clock exam={exam} />
        <button className="text-button" aria-haspopup="dialog" onClick={() => setOpen("answers")}>Finish</button>
      </div>
      <div className="bar"><i style={{ transform: `scaleX(${answered(exam) / items.length})` }} /></div>
      <div key={card.id} className="enter">
        <h1>{card.question}</h1>
        {card.kind === "choice" ? (
          <div className="answers" ref={list} role="radiogroup" aria-label="Answers">{options.map((o, i) => (
            <button key={o} role="radio" aria-checked={given[at] === o} aria-keyshortcuts={String(i + 1)} className={`answer glass ${given[at] === o ? "picked" : ""}`} onClick={() => answerAt(at, o)}>
              <kbd aria-hidden="true">{i + 1}</kbd><span>{o}</span>{given[at] === o && <Icon name="check" size={20} />}
            </button>
          ))}</div>
        ) : <>
          <label className="field" htmlFor="exam-typed">Your answer</label>
          <input id="exam-typed" ref={input} type="text" autoFocus autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={300} placeholder="Type it here" value={given[at]} onChange={(e) => answerAt(at, e.target.value)} />
        </>}
      </div>
      <div className="exam-move">
        <button className="secondary" disabled={!at} onClick={() => go(at - 1)}>Back</button>
        <button className="primary" onClick={next}>{last ? "Check and Finish" : given[at].trim() ? "Next" : "Skip"}</button>
      </div>

      {open === "answers" && (
        <Dialog title="Your Answers" kind="sheet" onClose={() => setOpen(undefined)}>
          <p className="muted">{empty ? `${count(empty, "question")} not answered yet. Empty ones count as wrong.` : "Every question is answered."} Tap a number to go back to it.</p>
          <ul className="exam-map">{items.map((item, i) => (
            <li key={item.card.id}><button className={given[i].trim() ? "filled" : ""} aria-current={i === at ? "step" : undefined} aria-label={`Question ${i + 1}, ${given[i].trim() ? "answered" : "not answered"}`} onClick={() => { go(i); setOpen(undefined); }}>{i + 1}</button></li>
          ))}</ul>
          <div className="dialog-actions">
            <button className="text-button card-delete" onClick={() => setOpen("discard")}>Discard</button>
            <button className="secondary" onClick={() => setOpen(undefined)}>Keep Going</button>
            <button className="primary" onClick={finishExam}>Finish Exam</button>
          </div>
        </Dialog>
      )}
      {open === "discard" && (
        <Dialog key="discard" title="Discard this exam?" onClose={() => setOpen(undefined)}>
          <p className="muted">Your answers so far won’t be saved or scored.</p>
          <div className="dialog-actions"><button className="secondary" onClick={() => setOpen("answers")}>Cancel</button><button className="danger" onClick={closeExam}>Discard</button></div>
        </Dialog>
      )}
    </div>
  );
}

/** Apart from the rest, so each second only redraws the time. It also ends the exam when time is up. */
function Clock({ exam }: { exam: Exam }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const check = () => { if (isOver(exam, Date.now())) finishExam(); else setNow(Date.now()); };
    check();
    const timer = setInterval(check, 500);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, [exam]);
  if (!exam.end) return <span className="muted">No time limit</span>;
  const left = Math.max(0, exam.end - now), soon = left <= 60_000;
  return <>
    <strong role="timer" className={`exam-clock ${soon ? "soon" : ""}`}><Icon name="timer" size={22} />{leftText(left)}</strong>
    <span className="unseen" role="status">{soon && "Less than 1 minute left"}</span>
  </>;
}
