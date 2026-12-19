"use client";
import { useCallback, useEffect, useState } from "react";
import type { Card, Deck } from "@/lib/decks/store";
import { readLesson } from "@/lib/lesson/saved";
import { partAround } from "@/lib/quiz/explain";
import { getKey } from "@/lib/settings/key";
import { KeyDialog } from "../settings/KeyDialog";
import { Dialog } from "../shared/Dialog";
import { Buddy } from "../shared/icons";
import "./styles/explain.css";

// Opening the same explanation again doesn't use up more of the Gemini limit.
const kept = new Map<string, string>();
type Answer = { text?: string; error?: string; needsKey?: boolean };

async function explain(deck: Deck, card: Card, given: string): Promise<Answer> {
  const lesson = (deck.lesson && await readLesson(deck.id)) || card.quote;
  const body = JSON.stringify({ question: card.question, answer: card.answer, given: given.slice(0, 500), lesson: partAround(lesson, card.quote) });
  try {
    const res = await fetch("/api/explain", { method: "POST", body, headers: { "Content-Type": "application/json", "x-gemini-key": getKey() } });
    return await res.json();
  } catch {
    return { error: "Adelyn couldn’t connect. Check your internet and try again." };
  }
}

/** Says a missed answer again in simpler words, using only the lesson (ark, 2026-12-19). */
export function ExplainDialog({ deck, card, given, onClose }: { deck: Deck; card: Card; given: string; onClose: () => void }) {
  const id = `${card.id} ${card.changedAt} ${given}`;
  const [answer, setAnswer] = useState<Answer | undefined>(() => (kept.has(id) ? { text: kept.get(id) } : undefined));
  const [tries, setTries] = useState(0);
  const again = useCallback(() => { setAnswer(undefined); setTries((n) => n + 1); }, []);

  useEffect(() => {
    if (kept.has(id)) return;
    let open = true;
    void explain(deck, card, given).then((found) => {
      if (found.text) kept.set(id, found.text);
      if (open) setAnswer(found);
    });
    return () => { open = false; };
    // A sync can replace the deck while this is open, and that shouldn't ask again.
  }, [id, tries]);

  if (answer?.needsKey) return <KeyDialog problem={getKey() ? answer.error : ""} onClose={onClose} onSaved={again} />;
  return (
    <Dialog title={card.answer} kind="sheet" onClose={onClose}>
      <div className="explain" aria-live="polite" aria-busy={!answer}>
        {!answer ? <div className="explain-wait"><Buddy mood="impressed" size={112} /><p className="muted">Finding simpler words…</p></div>
          : answer.text ? <><p>{answer.text}</p><p className="muted small">Written by AI from your lesson only.</p></>
          : <p className="error">{answer.error ?? "That didn’t work. Try again in a moment."}</p>}
      </div>
      <div className="dialog-actions">
        {answer && !answer.text && <button className="secondary" onClick={again}>Try Again</button>}
        <button className="primary" onClick={onClose}>Close</button>
      </div>
    </Dialog>
  );
}
