import { answeredToday, count, dayKey, niceDay, streakLength, type State } from "@/lib/decks/store";
import { streakOf } from "@/lib/streak/streak";
import { Buddy, Icon } from "../shared/icons";
import "./styles/streak.css";

export function StreakPanel({ state }: { state: State }) {
  const { frozen, freezes } = streakOf(state.streakDays, state.today);
  const n = streakLength(state), goal = state.profile.goal, answers = answeredToday(state);
  const reached = state.streakDays.includes(state.today);
  return (
    <aside className="streak glass" aria-label="Streak">
      <div className="streak-top">
        <div><p className="streak-count">{n}</p><h2>{n === 1 ? "day streak" : "days in a row"}</h2></div>
        <Buddy mood={reached ? "dancing" : "impressed"} size={112} />
      </div>
      <ul>{[6, 5, 4, 3, 2, 1, 0].map((ago) => {
        const day = dayKey(ago), on = state.streakDays.includes(day), saved = frozen.includes(day);
        return <li key={day} className={ago ? "" : "now"} aria-label={`${niceDay(day)}: ${on ? "goal reached" : saved ? "missed, saved by a freeze" : "not reached"}`}>
          <i className={on ? "on" : saved ? "saved" : ""}>{(on || saved) && <Icon name={on ? "check" : "snow"} size={18} />}</i>{new Date(`${day}T12:00`).toLocaleDateString("en-US", { weekday: "narrow" })}
        </li>;
      })}</ul>
      <div className="goal"><i style={{ transform: `scaleX(${reached ? 1 : Math.min(1, answers / goal)})` }} /></div>
      <p className="small">{reached ? "Today is done. See you tomorrow!" : `${answers} of ${count(goal, "question")} today`}</p>
      {freezes > 0 && <p className="small muted streak-freezes"><Icon name="snow" size={16} />{count(freezes, "streak freeze")} ready</p>}
    </aside>
  );
}
