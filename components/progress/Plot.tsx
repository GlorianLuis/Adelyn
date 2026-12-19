"use client";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import "./styles/progress.css";

export const HEIGHT = 200, TOP = 24, BOTTOM = 28, LEFT = 44;
/** Up from the bottom line, for a share from 0 to 1. */
export const y = (share: number) => HEIGHT - BOTTOM - share * (HEIGHT - BOTTOM - TOP);

type Props = {
  label: string;
  /** Where each point sits, for a drawing this wide. */
  places: (width: number) => number[];
  ticks: { share: number; text: string }[];
  tip: (i: number) => { value: string; note: string };
  children: (width: number, places: number[], active: number | undefined) => ReactNode;
};

/** The frame both charts share. Pointing at it, or the arrow keys, shows the nearest point's numbers. */
export function Plot({ label, places, ticks, tip, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState<number>();
  useEffect(() => {
    const watch = new ResizeObserver(([size]) => setWidth(Math.floor(size.contentRect.width)));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const xs = places(width), at = active !== undefined && active < xs.length ? active : undefined;
  function point(e: PointerEvent<HTMLDivElement>) {
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    setActive(xs.reduce((best, p, i) => (Math.abs(p - x) < Math.abs(xs[best] - x) ? i : best), 0));
  }
  function onKey(e: KeyboardEvent) {
    const last = xs.length - 1, now = at ?? last;
    const to = { ArrowLeft: Math.max(0, now - 1), ArrowRight: Math.min(last, now + 1), Home: 0, End: last }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    setActive(to);
  }
  const shown = at === undefined ? undefined : tip(at);
  return (
    <div className="plot" ref={box} role="group" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read it.`}
      onPointerMove={point} onPointerDown={point} onPointerLeave={(e) => { if (e.pointerType === "mouse") setActive(undefined); }} onFocus={() => setActive((i) => i ?? xs.length - 1)} onBlur={() => setActive(undefined)} onKeyDown={onKey}>
      {width > 0 && <svg width={width} height={HEIGHT} aria-hidden="true">
        {ticks.map((t) => <g key={t.share}><line className="plot-grid" x1={LEFT} x2={width} y1={y(t.share)} y2={y(t.share)} /><text x={LEFT - 10} y={y(t.share) + 4} textAnchor="end">{t.text}</text></g>)}
        {children(width, xs, at)}
      </svg>}
      {shown && <p className="plot-tip" style={{ left: Math.min(Math.max(xs[at!], 72), width - 72) }}><strong>{shown.value}</strong>{shown.note}</p>}
      <p className="unseen" aria-live="polite">{shown && `${shown.value}, ${shown.note}`}</p>
    </div>
  );
}
