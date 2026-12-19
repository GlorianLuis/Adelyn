"use client";
import { useEffect } from "react";
import { addMilestones, type State } from "@/lib/decks/store";
import { highest, milestoneText, newMilestones } from "@/lib/progress/milestones";
import { react } from "@/lib/settings/feedback";
import { Dialog } from "../shared/Dialog";
import { Buddy } from "../shared/icons";
import "./styles/milestones.css";

/** Celebrates what was just reached, once. The shell only shows it outside a quiz (ark, 2026-12-19). */
export function MilestoneDialog({ state }: { state: State }) {
  const ids = newMilestones(state);
  return ids.length ? <Celebrate key={ids.join()} ids={ids} state={state} /> : null;
}

function Celebrate({ ids, state }: { ids: string[]; state: State }) {
  const [first, ...more] = highest(ids).map((id) => ({ id, ...milestoneText(id, state.decks)! }));
  // Browsers only allow sound after a tap, so it stays quiet when the app has just opened.
  useEffect(() => { if (navigator.userActivation?.hasBeenActive) react("done"); }, []);
  const close = () => addMilestones(ids);
  return (
    <Dialog title="Milestone reached" wide onClose={close}>
      <div className="milestone">
        <Buddy mood="dancing" size={176} />
        <p className="muted">Milestone reached</p>
        <h2>{first.title}!</h2>
        <p>{first.text}</p>
        {more.length > 0 && <ul>{more.map((m) => <li key={m.id}>Also {m.title}</li>)}</ul>}
        <button className="primary" onClick={close}>Keep Going</button>
      </div>
    </Dialog>
  );
}
