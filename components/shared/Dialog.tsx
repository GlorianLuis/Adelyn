"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./icons";
import "./styles/dialog.css";

/** "modal" is for decisions. "sheet" slides up from the bottom on phones. "wide" has a close button in place of a heading. */
export function Dialog({ title, kind = "modal", wide = false, onClose, children }: { title: string; kind?: "modal" | "sheet"; wide?: boolean; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={`dialog ${kind} ${wide ? "wide" : ""}`} aria-label={title} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current && kind === "sheet") ref.current.close(); }}>
      <div className="dialog-body">{wide ? <button className="dialog-close" aria-label="Close" onClick={() => ref.current?.close()}><Icon name="close" /></button> : <h2>{title}</h2>}{children}</div>
    </dialog>
  );
}
