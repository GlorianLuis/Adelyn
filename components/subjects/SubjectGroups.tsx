"use client";
import { useState } from "react";
import { toStudy } from "@/lib/decks/plan";
import { count, setSetting, type State } from "@/lib/decks/store";
import { groupDecks } from "@/lib/subjects/subjects";
import { DeckRow } from "../decks/DeckRow";
import { Icon } from "../shared/icons";
import { EditSubject } from "./EditSubject";
import "./styles/subjects.css";

/** My Decks under their subjects, which fold away (ark, 2026-12-19). It's one plain list until there's a subject. */
export function SubjectGroups({ state }: { state: State }) {
  const [editing, setEditing] = useState<string>();
  const { decks, settings: { folded } } = state, groups = groupDecks(decks);
  if (!groups.some((g) => g.name)) return <ul className="decks">{decks.map((d) => <DeckRow key={d.id} deck={d} state={state} />)}</ul>;
  // Names that are gone are dropped here, so the list can't keep growing.
  const fold = (name: string) => setSetting({ folded: groups.map((g) => g.name).filter((n) => (n === name) !== folded.includes(n)) });

  return <>
    {groups.map((g) => {
      const open = !folded.includes(g.name), due = g.decks.reduce((n, d) => n + toStudy(state, d), 0);
      return (
        <section key={g.name} className="subject">
          <div className="subject-head">
            <button className="subject-toggle" aria-expanded={open} onClick={() => fold(g.name)}>
              <Icon name="down" size={20} />
              <span><strong>{g.name || "Other Decks"}</strong><span className="muted small">{count(g.decks.length, "deck")}{due > 0 && `, ${due} to study`}</span></span>
            </button>
            {g.name && <button className="text-button" aria-label={`Edit ${g.name}`} onClick={() => setEditing(g.name)}>Edit</button>}
            {g.name && <a className="secondary" aria-label={`${due ? "Study" : "Practice"} ${g.name}`} href={`#/subject/${encodeURIComponent(g.name)}${due ? "" : "/all"}`}>{due ? "Study" : "Practice"}</a>}
          </div>
          {open && <ul className="decks">{g.decks.map((d) => <DeckRow key={d.id} deck={d} state={state} />)}</ul>}
        </section>
      );
    })}
    {editing && <EditSubject name={editing} decks={decks} onClose={() => setEditing(undefined)} />}
  </>;
}
