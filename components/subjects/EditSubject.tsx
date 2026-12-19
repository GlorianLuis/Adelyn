"use client";
import { useState, type FormEvent } from "react";
import { count, setSubject, type Deck } from "@/lib/decks/store";
import { decksIn, LONGEST_NAME, subjectsOf, tidyName } from "@/lib/subjects/subjects";
import { Dialog } from "../shared/Dialog";

/** Renames a subject, or takes its decks out of it. The decks themselves always stay. */
export function EditSubject({ name, decks, onClose }: { name: string; decks: Deck[]; onClose: () => void }) {
  const [typed, setTyped] = useState(name);
  const [error, setError] = useState("");
  const inside = decksIn(decks, name).map((d) => d.id);
  const wanted = tidyName(typed, subjectsOf(decks).filter((s) => s !== name));
  const joins = wanted !== name && subjectsOf(decks).includes(wanted);

  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!wanted) { setError("Give the subject a name."); e.currentTarget.querySelector("input")?.focus(); return; }
    if (wanted !== name) setSubject(inside, wanted);
    onClose();
  }
  return (
    <Dialog title="Edit Subject" kind="sheet" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <label className="field" htmlFor="subject-name">Subject name</label>
        <input id="subject-name" type="text" autoComplete="off" maxLength={LONGEST_NAME} value={typed} aria-invalid={!!error} aria-describedby="subject-note" onChange={(e) => { setTyped(e.target.value); setError(""); }} />
        <div id="subject-note">{error ? <p className="error" role="alert">{error}</p>
          : joins && <p className="muted small">You already have {wanted}, so these decks will join it.</p>}</div>
        <p className="muted small">Removing the subject keeps its {count(inside.length, "deck")}. {inside.length === 1 ? "It moves" : "They move"} to the other decks.</p>
        <div className="dialog-actions">
          <button type="button" className="text-button card-delete" onClick={() => { setSubject(inside, ""); onClose(); }}>Remove Subject</button>
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary">Save</button>
        </div>
      </form>
    </Dialog>
  );
}
