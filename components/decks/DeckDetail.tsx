"use client";
import { useRef, useState, type FormEvent } from "react";
import { count, dayKey, deleteDeck, dueCount, niceDay, renameDeck, type Card, type Deck, type State } from "@/lib/decks/store";
import { planOf, studyLink, untilText } from "@/lib/decks/plan";
import { mistakes, nextDue, resumable, timesLeft } from "@/lib/decks/review";
import { LessonDialog } from "../lesson/LessonDialog";
import { Dialog } from "../shared/Dialog";
import { Icon } from "../shared/icons";
import { SubjectDialog } from "../subjects/SubjectDialog";
import { EditCard } from "./EditCard";
import { RoundChoice } from "./RoundChoice";
import "./styles/decks.css";
import "./styles/exam-plans.css";

export function DeckDetail({ deck, state }: { deck: Deck; state: State }) {
  const [open, setOpen] = useState<"rename" | "subject" | "delete" | "lesson">();
  const [editing, setEditing] = useState<Card>();
  const [error, setError] = useState("");
  const name = useRef<HTMLInputElement>(null);
  const due = dueCount(deck), next = nextDue(deck), resume = !!resumable(deck);
  const plan = planOf(state, deck.id), missed = mistakes(deck).length;
  const ahead = !!plan && !plan.today;
  const close = () => { setOpen(undefined); setError(""); };
  const when = (c: Card) => {
    const review = deck.review[c.id];
    return !review ? "New" : timesLeft(review) ? "Missed" : review.due <= dayKey() ? "Review now" : `Next: ${niceDay(review.due)}`;
  };
  function rename(e: FormEvent) {
    e.preventDefault();
    const value = name.current?.value.trim();
    if (!value) { setError("Give your deck a name."); name.current?.focus(); return; }
    renameDeck(deck.id, value);
    close();
  }

  return <>
    <a className="text-button" href="#/">Back to My Decks</a>
    <div className="decks-head">
      <div><h1>{deck.name}</h1>
        <p className="muted">{deck.subject && `${deck.subject}. `}{count(deck.questions.length, "question")}. {resume ? "You have a quiz in progress." : plan ? `${plan.event.title} is ${untilText(plan.day, state.today)}. ${plan.today ? `${plan.today} to study today.` : "Today’s part is done."}` : due ? `${due} to study now.` : next ? `All caught up. Next review: ${niceDay(next)}.` : ""}</p></div>
      <a className="primary" href={!resume && !due ? `#/study/${deck.id}/all` : ahead ? `#/study/${deck.id}` : studyLink(state, deck)}>{resume ? "Resume" : !due ? "Practice All" : ahead ? "Study Ahead" : "Study"}</a>
    </div>
    <div className="deck-lesson">
      {deck.lesson && <button className="secondary" onClick={() => setOpen("lesson")}>Read Lesson</button>}
      {missed > 0 && <a className="text-button" href={`#/practice/${deck.id}`}>Practice {count(missed, "Mistake")}</a>}
      {deck.lesson && <a className="text-button" href={`#/add/${deck.id}`}>Make New Questions</a>}
      <button className="text-button" onClick={() => setOpen("subject")}>{deck.subject ? "Change Subject" : "Add to a Subject"}</button>
    </div>
    {deck.questions.length > 10 && <div className="round-choice"><RoundChoice round={state.settings.round} /></div>}
    <section className="sessions glass">
      <h2>Past Sessions</h2>
      {deck.sessions.length
        ? <ul>{deck.sessions.map((s) => <li key={s.id}><span>{niceDay(s.when)}</span><strong>{s.right}/{s.of}</strong></li>)}</ul>
        : <p className="muted">Your scores show up here after your first session.</p>}
    </section>
    <section className="cards glass">
      <h2>Questions</h2>
      <p className="muted small">Tap one to fix it.</p>
      <ul>{deck.questions.map((c) => (
        <li key={c.id}><button onClick={() => setEditing(c)}>
          <span><strong>{c.question}</strong><span className="muted small">{c.answer}</span></span>
          <span className="muted small card-when">{when(c)}</span><Icon name="next" size={20} />
        </button></li>
      ))}</ul>
    </section>
    <div className="deck-actions">
      <button className="text-button" onClick={() => setOpen("rename")}>Rename Deck</button>
      <button className="text-button delete" onClick={() => setOpen("delete")}>Delete Deck</button>
    </div>
    {open === "lesson" && <LessonDialog deck={deck} onClose={close} />}
    {editing && <EditCard deckId={deck.id} card={editing} only={deck.questions.length === 1} onClose={() => setEditing(undefined)} />}
    {open === "subject" && <SubjectDialog deck={deck} decks={state.decks} onClose={close} />}
    {open === "rename" && (
      <Dialog title="Rename Deck" kind="sheet" onClose={close}>
        <form onSubmit={rename} noValidate>
          <label className="field" htmlFor="deck-name">Deck name</label>
          <input id="deck-name" ref={name} type="text" maxLength={60} defaultValue={deck.name} aria-invalid={!!error} />
          <p className="error" role="alert">{error}</p>
          <div className="dialog-actions"><button type="button" className="secondary" onClick={close}>Cancel</button><button className="primary">Rename</button></div>
        </form>
      </Dialog>
    )}
    {open === "delete" && (
      <Dialog title={`Delete ${deck.name}?`} onClose={close}>
        <p className="muted">Its questions, lesson and past sessions will be gone from every device. Only a backup can bring them back.</p>
        <div className="dialog-actions">
          <button className="secondary" onClick={close}>Cancel</button>
          <button className="danger" onClick={() => { location.hash = "#/"; deleteDeck(deck.id); }}>Delete</button>
        </div>
      </Dialog>
    )}
  </>;
}
