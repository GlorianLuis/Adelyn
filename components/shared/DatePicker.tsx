"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { dayText, firstOfMonth, monthDays, otherMonth } from "@/lib/calendar/calendar";
import { dayKey } from "@/lib/decks/store";
import { Icon } from "./icons";
import "./styles/date-picker.css";

type Props = {
  value: string; onChange: (day: string) => void;
  /** Shows "label" above the button. Without it, the label is only read aloud. */
  heading?: boolean; label: string;
  /** The first day that can be picked. */
  min?: string;
  /** Words for "no date", which adds a button that clears it. */
  none?: string;
  className?: string; children?: ReactNode;
};

/** A small month that opens from a button, in place of the browser's own date box. */
export function DatePicker({ value, onChange, heading, label, min = "", none, className = "select-button", children }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState("");
  const shown = month || firstOfMonth(value || min || dayKey());

  useEffect(() => {
    if (!open) return;
    const close = () => pop.current?.hidePopover();
    addEventListener("scroll", close, true);
    addEventListener("resize", close);
    return () => { removeEventListener("scroll", close, true); removeEventListener("resize", close); };
  }, [open]);

  function place() {
    const box = button.current!.getBoundingClientRect(), menu = pop.current!, height = 412;
    setMonth("");
    menu.style.left = `${Math.max(8, Math.min(box.left, innerWidth - 328))}px`;
    menu.style.top = `${box.bottom + height + 8 > innerHeight ? Math.max(8, Math.min(box.top - height - 8, innerHeight - height - 8)) : box.bottom + 8}px`;
  }
  function choose(day: string) {
    onChange(day);
    pop.current?.hidePopover();
    button.current?.focus();
  }
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    const all = [...e.currentTarget.querySelectorAll("button")], at = all.indexOf(e.target as HTMLButtonElement);
    if (step && at >= 0) { e.preventDefault(); all[at + step]?.focus(); }
  }

  return (
    <div className="date-picker">
      {heading && <span className="field" id={`${id}-label`}>{label}</span>}
      <button ref={button} type="button" className={className} popoverTarget={id} aria-expanded={open}
        {...(heading ? { "aria-labelledby": `${id}-label ${id}-value` } : { "aria-label": label })}>
        <span id={`${id}-value`}>{children ?? (value ? dayText(value, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : none)}</span><Icon name="down" size={20} />
      </button>
      <div ref={pop} id={id} popover="auto" role="dialog" aria-label={label} className="date-pop"
        onBeforeToggle={(e) => { if (e.newState === "open") place(); }} onToggle={(e) => setOpen(e.newState === "open")}>
        {open && <>
          <div className="date-head">
            <strong aria-live="polite">{dayText(shown, { month: "long", year: "numeric" })}</strong>
            <button type="button" aria-label="Previous month" onClick={() => setMonth(otherMonth(shown, -1))}><Icon name="prev" size={20} /></button>
            <button type="button" aria-label="Next month" onClick={() => setMonth(otherMonth(shown, 1))}><Icon name="next" size={20} /></button>
          </div>
          <div className="date-days" aria-hidden="true">{[..."SMTWTFS"].map((d, i) => <span key={i}>{d}</span>)}</div>
          <div className="date-days" onKeyDown={onKey}>{monthDays(shown).map((d) => (
            <button key={d} type="button" disabled={d < min} className={d.slice(0, 7) === shown.slice(0, 7) ? "" : "other"} aria-current={d === dayKey() ? "date" : undefined} aria-pressed={d === value}
              aria-label={dayText(d, { weekday: "long", month: "long", day: "numeric", year: "numeric" })} onClick={() => choose(d)}>{Number(d.slice(8))}</button>
          ))}</div>
          <div className="date-foot">
            {none && value && <button type="button" className="text-button" onClick={() => choose("")}>{none}</button>}
            {dayKey() >= min && <button type="button" className="text-button" onClick={() => choose(dayKey())}>Today</button>}
          </div>
        </>}
      </div>
    </div>
  );
}
