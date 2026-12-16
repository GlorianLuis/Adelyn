"use client";
import { useState } from "react";
import { count, deleteDeck, niceDay, type Deck } from "@/lib/decks/store";
import { Dialog } from "../shared/Dialog";
import "./styles/decks.css";

export function DeckDetail({ deck }: { deck: Deck }) {
  const [asking, setAsking] = useState(false);
  return <>
    <a className="text-button" href="#/">Back to My Decks</a>
    <div className="decks-head">
      <div><h1>{deck.name}</h1><p className="muted">{count(deck.questions.length, "question")}</p></div>
      <a className="primary" href={`#/study/${deck.id}`}>{deck.progress ? "Resume" : "Study"}</a>
    </div>
    <section className="sessions glass">
      <h2>Past Sessions</h2>
      {deck.sessions.length
        ? <ul>{deck.sessions.map((s, i) => <li key={deck.sessions.length - i}><span>{niceDay(s.when)}</span><strong>{s.right}/{s.of}</strong></li>)}</ul>
        : <p className="muted">Your scores show up here after your first session.</p>}
    </section>
    <button className="text-button delete" onClick={() => setAsking(true)}>Delete Deck</button>
    {asking && (
      <Dialog title={`Delete ${deck.name}?`} onClose={() => setAsking(false)}>
        <p className="muted">Its questions and past sessions will be gone for good.</p>
        <div className="dialog-actions">
          <button className="secondary" onClick={() => setAsking(false)}>Cancel</button>
          <button className="danger" onClick={() => { location.hash = "#/"; deleteDeck(deck.id); }}>Delete</button>
        </div>
      </Dialog>
    )}
  </>;
}
