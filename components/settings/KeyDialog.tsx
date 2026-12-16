"use client";
import { useEffect, useRef, useState } from "react";
import { checkKey, setKey, useKey } from "@/lib/settings/key";
import { Dialog } from "../shared/Dialog";
import { Icon } from "../shared/icons";
import "./styles/key-dialog.css";

type Props = { problem?: string; onClose: () => void; onSaved: () => void };
type Status = "idle" | "checking" | "ok";

/** Where to get a Gemini key and where to paste it. A pasted key is checked and saved by itself, with no save button (ark, 2026-12-16). */
export function KeyDialog({ problem = "", onClose, onSaved }: Props) {
  const saved = useKey();
  const [value, setValue] = useState(saved);
  const [error, setError] = useState(problem);
  const [status, setStatus] = useState<Status>("idle");
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Only the newest check counts, and none do once this closes.
  const latest = useRef(0);
  useEffect(() => () => { clearTimeout(timer.current); latest.current = -1; }, []);

  async function check(key: string) {
    clearTimeout(timer.current);
    if (!key || status === "ok") return;
    const mine = ++latest.current;
    setError("");
    setStatus("checking");
    const wrong = await checkKey(key) || (latest.current === mine && !setKey(key) ? "This browser couldn’t save the key. Check that it isn’t in private mode." : "");
    if (latest.current !== mine) return;
    setError(wrong);
    setStatus(wrong ? "idle" : "ok");
    // A short pause, so the check mark can be seen.
    if (!wrong) timer.current = setTimeout(onSaved, 900);
  }
  function change(next: string) {
    clearTimeout(timer.current);
    latest.current++;
    setValue(next);
    setError("");
    setStatus("idle");
    const key = next.trim();
    if (key && key !== saved) timer.current = setTimeout(() => check(key), 500);
  }

  return (
    <Dialog title={saved && status !== "ok" ? "Gemini key" : "Add your Gemini key"} kind="sheet" onClose={onClose}>
      <p className="muted">Gemini reads your lesson and writes the questions. It needs a key, which is free from Google.</p>
      <a className="secondary key-link" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a Free Key</a>
      <form onSubmit={(e) => { e.preventDefault(); void check(value.trim()); }} noValidate>
        <label className="field" htmlFor="gemini-key">Paste your key</label>
        <div className="key-box">
          <input id="gemini-key" type={visible ? "text" : "password"} value={value} onChange={(e) => change(e.target.value)} readOnly={status === "ok"} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-invalid={!!error} aria-describedby="key-error key-help" />
          <button type="button" className="text-button" aria-label={visible ? "Hide key" : "Show key"} onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button>
        </div>
        <p id="key-error" className="error" role="alert">{error}</p>
        <p id="key-help" className={`small key-status ${status === "ok" ? "good" : "muted"}`} role="status">
          {status === "checking" ? <><i className="key-spin" />Checking your key…</> : status === "ok" ? <><Icon name="check" size={18} />Your key works and is saved.</> : "Saves by itself, on this device only. It’s used just to make your quizzes."}
        </p>
        <div className="dialog-actions">
          {saved && status === "idle" && <button type="button" className="text-button key-remove" onClick={() => { setKey(""); onClose(); }}>Remove Key</button>}
          {error && value.trim() && <button className="text-button">Check Again</button>}
          <button type="button" className="secondary" onClick={status === "ok" ? onSaved : onClose}>Close</button>
        </div>
      </form>
    </Dialog>
  );
}
