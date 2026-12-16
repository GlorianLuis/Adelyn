"use client";
import { useEffect, useRef, useState } from "react";
import { notices, update, type State } from "@/lib/decks/store";
import { Buddy, Icon } from "../shared/icons";
import "./styles/notifications.css";

export function Notifications({ state }: { state: State }) {
  const [open, setOpen] = useState(false);
  const bell = useRef<HTMLButtonElement>(null);
  const list = notices(state);
  const unread = list.filter((n) => !state.readNotices.includes(n.id));
  const read = (ids: string[]) => update((s) => ({ readNotices: [...new Set([...s.readNotices, ...ids])] }));

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); bell.current?.focus(); } };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button ref={bell} className="chip glass" aria-expanded={open} aria-label={`Notifications, ${unread.length} unread`} onClick={() => setOpen(!open)}>
        <Icon name={state.settings.quiet ? "quiet" : "bell"} />
        {unread.length > 0 && !state.settings.quiet && <span className="unread" />}
      </button>
      {open && <>
        <div className="shade" onClick={() => setOpen(false)} />
        <section className="notices" aria-label="Notifications">
          <div className="notices-head"><h2>Notifications</h2>{unread.length > 0 && <button className="text-button" onClick={() => read(unread.map((n) => n.id))}>Mark All Read</button>}</div>
          {list.length ? (
            <ul>{list.map((n) => (
              <li key={n.id}><a href={n.href} onClick={() => { read([n.id]); setOpen(false); }}>
                <i className={state.readNotices.includes(n.id) ? "" : "new"} />
                <span><strong>{n.title}</strong><span className="muted small">{n.text}</span></span>
              </a></li>
            ))}</ul>
          ) : <div className="notices-empty"><Buddy mood="sleeping" size={112} /><p>All quiet here.</p></div>}
        </section>
      </>}
    </>
  );
}
