import { niceDay, type State } from "@/lib/decks/store";
import { milestoneText, nextMilestones } from "@/lib/progress/milestones";
import { Icon } from "../shared/icons";
import "./styles/milestones.css";

/** What comes next, then everything reached so far, newest first. */
export function Milestones({ state }: { state: State }) {
  const next = nextMilestones(state);
  const done = Object.entries(state.milestones).sort(([, a], [, b]) => b.localeCompare(a)).flatMap(([id, day]) => { const text = milestoneText(id, state.decks); return text ? [{ id, day, title: text.title }] : []; });
  return (
    <section className="progress-part glass">
      <h2>Milestones</h2>
      <ul className="milestones">
        {next.map((m) => <li key={m.title} className="coming"><span><strong>{m.title}</strong><span className="muted small">{m.now} of {m.of}</span></span><i><b style={{ transform: `scaleX(${m.now / m.of})` }} /></i></li>)}
        {done.map((m) => <li key={m.id}><Icon name="check" size={20} /><strong>{m.title}</strong><span className="muted small">{niceDay(m.day)}</span></li>)}
      </ul>
    </section>
  );
}
