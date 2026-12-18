"use client";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Icon } from "./icons";
import "./styles/select.css";

type Option = { value: string; label: string };
type Props = { label: string; name?: string; options: Option[]; value: string; onChange: (value: string) => void };

/** A dropdown in the app's own style. The list is a popover, so dialogs can't cut it off. */
export function Select({ label, name, options, value, onChange }: Props) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const chosen = Math.max(0, options.findIndex((o) => o.value === value));

  // The list is pinned to the screen, so it closes rather than drift from its button.
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (e.target !== list.current) list.current?.hidePopover(); };
    addEventListener("scroll", close, true);
    addEventListener("resize", close);
    return () => { removeEventListener("scroll", close, true); removeEventListener("resize", close); };
  }, [open]);

  // A long list, such as times, follows the highlighted choice.
  useEffect(() => {
    const menu = list.current!, top = active * 48;
    if (open && top < menu.scrollTop) menu.scrollTop = top;
    else if (open && top + 64 > menu.scrollTop + menu.clientHeight) menu.scrollTop = top + 64 - menu.clientHeight;
  }, [open, active]);

  function place() {
    const box = button.current!.getBoundingClientRect(), menu = list.current!;
    const height = Math.min(options.length, 6) * 48 + 16;
    const above = box.bottom + height + 16 > innerHeight && box.top > height + 16;
    menu.style.left = `${box.left}px`;
    menu.style.width = `${box.width}px`;
    menu.style.top = `${above ? box.top - height - 8 : box.bottom + 8}px`;
    menu.style.maxHeight = `${height}px`;
    setActive(chosen);
  }
  function choose(i: number) {
    onChange(options[i].value);
    list.current?.hidePopover();
    button.current?.focus();
  }
  function onKey(e: KeyboardEvent) {
    const last = options.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(last, active + 1), ArrowUp: Math.max(0, active - 1), Home: 0, End: last };
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); list.current?.showPopover(); }
    } else if (e.key in moves) { e.preventDefault(); setActive(moves[e.key]); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
    else if (e.key === "Tab") list.current?.hidePopover();
  }

  return (
    <div className="select">
      <span className="field" id={`${id}-label`}>{label}</span>
      <button ref={button} type="button" role="combobox" className="select-button" popoverTarget={`${id}-list`} onKeyDown={onKey}
        aria-expanded={open} aria-haspopup="listbox" aria-controls={`${id}-list`} aria-labelledby={`${id}-label ${id}-value`} aria-activedescendant={open ? `${id}-${active}` : undefined}>
        <span id={`${id}-value`}>{options[chosen].label}</span><Icon name="down" size={20} />
      </button>
      <ul ref={list} id={`${id}-list`} popover="auto" role="listbox" aria-labelledby={`${id}-label`} className="select-list"
        onBeforeToggle={(e) => { if (e.newState === "open") place(); }} onToggle={(e) => setOpen(e.newState === "open")}>
        {options.map((o, i) => (
          <li key={o.value} id={`${id}-${i}`} role="option" aria-selected={i === chosen} className={i === active ? "active" : ""} onPointerMove={() => setActive(i)} onClick={() => choose(i)}>
            {o.label}{i === chosen && <Icon name="check" size={20} />}
          </li>
        ))}
      </ul>
      {name && <input type="hidden" name={name} value={value} />}
    </div>
  );
}
