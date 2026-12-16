"use client";
import { useState, type FormEvent } from "react";
import { deleteCard, saveCard, type Card } from "@/lib/decks/store";
import { plain } from "@/lib/quiz/faithful";
import { Dialog } from "../shared/Dialog";

export function EditCard({ deckId, card, only, onClose }: { deckId: string; card: Card; only: boolean; onClose: () => void }) {
  const [problem, setProblem] = useState<{ field: string; message: string }>();
  const [deleting, setDeleting] = useState(false);
  const invalid = (field: string) => ({ name: field, id: `card-${field}`, "aria-invalid": problem?.field === field });
  const error = (field: string) => <p className="error" role="alert">{problem?.field === field && problem.message}</p>;

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form);
    const text = (field: string) => String(data.get(field) ?? "").trim();
    const stop = (field: string, message: string) => { setProblem({ field, message }); form.querySelector<HTMLElement>(`[name=${field}]`)?.focus(); };
    const question = text("question"), answer = text("answer"), wrong = card.wrong.map((_, i) => text(`wrong${i}`));
    if (!question) return stop("question", "Write a question.");
    if (!answer) return stop("answer", "Write the answer.");
    for (const [i, option] of wrong.entries()) {
      if (!option) return stop(`wrong${i}`, "Fill in this choice.");
      if ([answer, ...wrong.slice(0, i)].some((o) => plain(o) === plain(option))) return stop(`wrong${i}`, "This is the same as another choice.");
    }
    const accepted = card.kind === "typed" ? text("accepted").split("\n").map((a) => a.trim()).filter(Boolean) : card.accepted;
    saveCard(deckId, { ...card, question, answer, wrong, accepted });
    onClose();
  }

  if (deleting) return (
    <Dialog key="delete" title={only ? "This is the last question" : "Delete this question?"} onClose={onClose}>
      <p className="muted">{only ? "A deck needs at least one question. You can delete the whole deck instead." : "It will be gone from every device."}</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={() => setDeleting(false)}>{only ? "Go Back" : "Cancel"}</button>
        {!only && <button className="danger" onClick={() => { deleteCard(deckId, card.id); onClose(); }}>Delete</button>}
      </div>
    </Dialog>
  );
  return (
    <Dialog key="edit" title="Edit Question" kind="sheet" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <label className="field" htmlFor="card-question">Question</label>
        <textarea {...invalid("question")} className="short" defaultValue={card.question} />{error("question")}
        <label className="field" htmlFor="card-answer">Answer</label>
        <input type="text" {...invalid("answer")} defaultValue={card.answer} />{error("answer")}
        {card.wrong.map((option, i) => <div key={i}>
          <label className="field" htmlFor={`card-wrong${i}`}>Wrong choice {i + 1}</label>
          <input type="text" {...invalid(`wrong${i}`)} defaultValue={option} />{error(`wrong${i}`)}
        </div>)}
        {card.kind === "typed" && <>
          <label className="field" htmlFor="card-accepted">Also accept, one per line (optional)</label>
          <textarea id="card-accepted" name="accepted" className="short" defaultValue={card.accepted.join("\n")} />
        </>}
        <p className="field">From your lesson</p>
        <blockquote>{card.quote}</blockquote>
        <div className="dialog-actions">
          <button type="button" className="text-button card-delete" onClick={() => setDeleting(true)}>Delete Question</button>
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
}
