"use client";
import { useEffect } from "react";
import { notices, update, type State } from "@/lib/decks/store";
import { Buddy } from "../shared/icons";
import "./styles/notifications.css";

export const unreadNotices = (state: State) => notices(state).filter((n) => !state.readNotices.includes(n.id));

/** The list itself. The sidebar and the phone's top bar each have a button that opens it. */
export function Notifications({ state, onClose }: { state: State; onClose: (refocus?: boolean) => void }) {
  const list = notices(state), unread = unreadNotices(state);
  const read = (ids: string[]) => update((s) => ({ readNotices: [...new Set([...s.readNotices, ...ids])] }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(true); };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="shade" onClick={() => onClose()} />
      <section className="notices" aria-label="Reminders">
        <div className="notices-head"><h2>Reminders</h2>{unread.length > 0 && <button className="text-button" onClick={() => read(unread.map((n) => n.id))}>Mark All Read</button>}</div>
        {list.length ? (
          <ul>{list.map((n) => (
            <li key={n.id}><a href={n.href} onClick={() => { read([n.id]); onClose(); }}>
              <i className={state.readNotices.includes(n.id) ? "" : "new"} />
              <span><strong>{n.title}</strong><span className="muted small">{n.text}</span></span>
            </a></li>
          ))}</ul>
        ) : <div className="notices-empty"><Buddy mood="sleeping" size={112} /><p>All quiet here.</p></div>}
      </section>
    </>
  );
}
