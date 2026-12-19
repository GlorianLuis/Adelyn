import { useEffect, type ReactNode } from "react";
import { splitByAnswer } from "@/lib/quiz/highlight";
import type { Question } from "@/lib/quiz/types";
import { Buddy } from "../shared/icons";
import "./styles/feedback.css";

/**
 * After an answer, the buddy holds up the lesson with the answer marked in it,
 * like on the waiting screen (ark, 2026-12-16). "children" are the buttons.
 */
export function Feedback({ question: q, right, overruled, shaky, children }: { question: Question; right: boolean; overruled: boolean; shaky: boolean; children: ReactNode }) {
  // Older decks can still have a bullet in front of the line.
  const parts = splitByAnswer(q.quote.replace(/^[•●○▪■◦]\s*/, ""), q.answer);
  const marked = parts.length > 1;

  // Everything fits on one screen now, but the person may have scrolled before answering.
  useEffect(() => { scrollTo(0, 0); }, []);

  return (
    <div className="feedback">
      <p className={`verdict ${right ? "good" : "bad"}`}>
        {overruled ? "Marked correct. This answer will count from now on." : right ? shaky ? "Right! It comes back tomorrow" : "You got it!" : marked ? "Not quite, look here" : `Not quite. It’s ${q.answer}`}
      </p>
      {!right && marked && <p className="unseen">The answer is {q.answer}.</p>}
      <div className="peek"><Buddy key={String(right)} mood={right ? "impressed" : "adelyn"} size={176} /></div>
      <div className={`lesson-page ${q.quote.length > 170 ? "long" : ""}`}>
        <span className="unseen">From your lesson:</span>
        <i /><i />
        <p>{parts.map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part))}</p>
        <i /><i />
      </div>
      {children}
    </div>
  );
}
