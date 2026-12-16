"use client";
import { useRef, useState, type FormEvent } from "react";
import { checkKey, setKey, useKey } from "@/lib/settings/key";
import { Dialog } from "../shared/Dialog";
import "./styles/key-dialog.css";

type Props = { problem?: string; onClose: () => void; onSaved: () => void };

/** Where to get a Gemini key and where to paste it. The key is checked before it is saved. */
export function KeyDialog({ problem = "", onClose, onSaved }: Props) {
  const saved = useKey();
  const [error, setError] = useState(problem);
  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const key = input.current?.value.trim() ?? "";
    const stop = (message: string) => { setError(message); setBusy(false); input.current?.focus(); };
    if (!key) return stop("Paste your key first.");
    setError("");
    setBusy(true);
    const wrong = await checkKey(key);
    // Closed while checking: don't save behind their back.
    if (!input.current) return;
    if (wrong) return stop(wrong);
    if (!setKey(key)) return stop("This browser couldn’t save the key. Check that it isn’t in private mode.");
    onSaved();
  }

  return (
    <Dialog title={saved ? "Gemini key" : "Add your Gemini key"} kind="sheet" onClose={onClose}>
      <p className="muted">Gemini reads your lesson and writes the questions. It needs a key, which is free from Google.</p>
      <a className="secondary key-link" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a Free Key</a>
      <form onSubmit={save} noValidate>
        <label className="field" htmlFor="gemini-key">Paste your key</label>
        <div className="key-box">
          <input id="gemini-key" ref={input} type={visible ? "text" : "password"} defaultValue={saved} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={!!error} aria-describedby="key-error key-help" />
          <button type="button" className="text-button" aria-label={visible ? "Hide key" : "Show key"} onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
        </div>
        <p id="key-error" className="error" role="alert">{error}</p>
        <p id="key-help" className="muted small">Saved on this device only. It’s used just to make your quizzes.</p>
        <div className="dialog-actions">
          {saved && <button type="button" className="text-button key-remove" onClick={() => { setKey(""); onClose(); }}>Remove Key</button>}
          <button type="button" className="secondary" onClick={onClose}>Cancel</button>
          <button className="primary">{busy ? "Checking…" : "Save Key"}</button>
        </div>
      </form>
    </Dialog>
  );
}
