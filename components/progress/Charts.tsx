import { daysBetween, dayText } from "@/lib/calendar/calendar";
import type { scores } from "@/lib/progress/stats";
import { HEIGHT, LEFT, Plot, TOP, BOTTOM, y } from "./Plot";

export const shortDay = (day: string) => dayText(day, { month: "short", day: "numeric" });
type Score = ReturnType<typeof scores>[number];

export function ScoreLine({ points }: { points: Score[] }) {
  const first = points[0].day, span = daysBetween(first, points[points.length - 1].day);
  return (
    <Plot label="Scores over time" ticks={[0, 0.5, 1].map((share) => ({ share, text: `${share * 100}%` }))}
      places={(width) => points.map((p) => LEFT + 12 + (daysBetween(first, p.day) / span) * (width - LEFT - 32))}
      tip={(i) => ({ value: `${points[i].percent}%`, note: `${points[i].right} of ${points[i].of}, ${shortDay(points[i].day)}` })}>
      {(width, xs, active) => {
        const last = points.length - 1;
        // The number goes on the side the line doesn't come from, unless it would leave the chart.
        const falling = points[last].percent < points[last - 1].percent && points[last].percent > 15;
        return <>
          {active !== undefined && <line className="plot-cross" x1={xs[active]} x2={xs[active]} y1={TOP} y2={HEIGHT - BOTTOM} />}
          <polyline className="plot-line" points={points.map((p, i) => `${xs[i]},${y(p.percent / 100)}`).join(" ")} />
          {points.map((p, i) => (i === last || i === active || points.length <= 12) && <circle key={p.day} className="plot-dot" cx={xs[i]} cy={y(p.percent / 100)} r={i === active ? 6 : 4.5} />)}
          <text x={xs[0]} y={HEIGHT - 6} textAnchor="start">{shortDay(first)}</text>
          <text x={xs[last]} y={HEIGHT - 6} textAnchor="end">{shortDay(points[last].day)}</text>
          {active === undefined && <text className="plot-value" x={xs[last] + 6} y={y(points[last].percent / 100) + (falling ? 22 : -12)} textAnchor="end">{points[last].percent}%</text>}
        </>;
      }}
    </Plot>
  );
}

/** A round number to end the scale on, so its half is round too. */
const niceTop = (most: number) => [2, 4, 10, 20, 40, 60, 100, 120, 200, 240, 300, 400, 600].find((n) => n >= most) ?? Math.ceil(most / 200) * 200;

export type DayBar = { day: string; value: number };
export function DayBars({ label, days, text }: { label: string; days: DayBar[]; text: (value: number) => string }) {
  const top = niceTop(Math.max(...days.map((d) => d.value)));
  return (
    <Plot label={label} ticks={[0, 0.5, 1].map((share) => ({ share, text: (top * share).toLocaleString("en-US") }))}
      places={(width) => days.map((_, i) => LEFT + ((i + 0.5) * (width - LEFT)) / days.length)}
      tip={(i) => ({ value: text(days[i].value), note: shortDay(days[i].day) })}>
      {(width, xs, active) => {
        const thick = Math.min(24, (width - LEFT) / days.length - 4);
        return <>
          {days.map((d, i) => {
            const h = y(0) - y(d.value / top), r = Math.min(4, h), x = xs[i] - thick / 2;
            return d.value > 0 && <path key={d.day} className={`plot-bar ${i === active ? "on" : ""}`} d={`M${x} ${y(0)}v${r - h}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}v${h - r}z`} />;
          })}
          {/* Every third or fourth day is named, and always today. */}
          {days.map((d, i) => (days.length - 1 - i) % 4 === 0 && <text key={d.day} x={i === days.length - 1 ? width : xs[i]} y={HEIGHT - 6} textAnchor={i === days.length - 1 ? "end" : "middle"}>{i === days.length - 1 ? "Today" : shortDay(d.day)}</text>)}
        </>;
      }}
    </Plot>
  );
}
