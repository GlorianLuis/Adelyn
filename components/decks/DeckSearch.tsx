"use client";
import { useState, type ReactNode } from "react";
import { searchCards } from "@/lib/decks/search";
import { count, type Deck } from "@/lib/decks/store";
import { Icon } from "../shared/icons";
import { CardRow } from "../study/CardRow";
import { EditCard } from "./EditCard";
import "./styles/deck-search.css";

const MOST = 50;

/** Finds a question or term in any deck (ark, 2026-12-19). "children" is what shows when nothing is typed. */
export function DeckSearch({ decks, children }: { decks: Deck[]; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ deckId: string; cardId: string }>();
  const found = searchCards(decks, query), any = found.decks.length + found.cards.length > 0;
  const deck = decks.find((d) => d.id === editing?.deckId), card = deck?.questions.find((c) => c.id === editing?.cardId);

  return <>
    <div className="deck-search">
      <Icon name="search" size={20} />
      <input type="text" enterKeyHint="search" autoComplete="off" aria-label="Search all decks" placeholder="Search all decks" value={query}
        onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQuery(""); if (e.key === "Enter") e.currentTarget.blur(); }} />
      {query && <button aria-label="Clear search" onClick={() => setQuery("")}><Icon name="close" size={20} /></button>}
    </div>
    <p className="unseen" role="status">{query.trim() && `${count(found.cards.length, "question")} found`}</p>
    {!query.trim() ? children : !any ? <p className="muted deck-search-none">Nothing in your decks matches that.</p> : <>
      {found.decks.length > 0 && <ul className="deck-search-decks">{found.decks.map((d) => <li key={d.id}><a href={`#/deck/${d.id}`}><strong>{d.name}</strong><span className="muted small">{count(d.questions.length, "question")}</span><Icon name="next" size={20} /></a></li>)}</ul>}
      {found.cards.length > 0 && <section className="deck-search-cards glass">
        <h2>{count(found.cards.length, "Question")}</h2>
        <ul>{found.cards.slice(0, MOST).map(({ deck: d, card: c }) => (
          <li key={`${d.id} ${c.id}`}><CardRow card={c} note={d.name}>
            <button className="text-button" onClick={() => setEditing({ deckId: d.id, cardId: c.id })}>Edit</button>
            <a className="text-button" href={`#/deck/${d.id}`}>Open Deck</a>
          </CardRow></li>
        ))}</ul>
        {found.cards.length > MOST && <p className="muted small">Showing the first {MOST}. Add another word to narrow it down.</p>}
      </section>}
    </>}
    {deck && card && <EditCard deckId={deck.id} card={card} only={deck.questions.length === 1} onClose={() => setEditing(undefined)} />}
  </>;
}
