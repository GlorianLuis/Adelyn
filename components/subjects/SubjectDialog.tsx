"use client";
import { useState } from "react";
import { setSubject, type Deck } from "@/lib/decks/store";
import { subjectsOf } from "@/lib/subjects/subjects";
import { Dialog } from "../shared/Dialog";
import { SubjectField } from "./SubjectField";
import "./styles/subjects.css";

/** Chooses which subject a deck is in. */
export function SubjectDialog({ deck, decks, onClose }: { deck: Deck; decks: Deck[]; onClose: () => void }) {
  const [name, setName] = useState(deck.subject ?? "");
  return (
    <Dialog title={deck.subject ? "Change Subject" : "Add to a Subject"} kind="sheet" onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); setSubject([deck.id], name); onClose(); }} noValidate>
        <SubjectField subjects={subjectsOf(decks)} value={name} onChange={setName} />
        <p className="muted small">Decks in the same subject are kept together in My Decks.</p>
        <div className="dialog-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary">Save</button></div>
      </form>
    </Dialog>
  );
}
