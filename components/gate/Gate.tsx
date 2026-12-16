"use client";
import { useRef, useState, type FormEvent } from "react";
import { Buddy } from "../shared/icons";
import "./styles/gate.css";

export function Gate({ ready }: { ready: boolean }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const passcode = input.current?.value ?? "";
    const stop = (message: string) => { setError(message); setBusy(false); input.current?.focus(); };
    if (!passcode) return stop("Type your passcode first.");
    setBusy(true);
    try {
      const res = await fetch("/api/session", { method: "POST", body: JSON.stringify({ passcode }) });
      if (res.ok) return location.reload();
      stop((await res.json()).error);
    } catch { stop("The connection dropped. Try again."); }
  }

  return (
    <main className="gate">
      <div className="gate-panel glass enter">
        <Buddy mood="adelyn" size={128} />
        <h1>Hi, Adelyn</h1>
        {ready ? (
          <form onSubmit={signIn} noValidate>
            <label className="field" htmlFor="passcode">Passcode</label>
            <input id="passcode" ref={input} type="password" autoComplete="current-password" aria-invalid={!!error} aria-describedby="pass-error" />
            <p id="pass-error" className="error" role="alert">{error}</p>
            <button className="primary">{busy ? "Signing In…" : "Sign In"}</button>
          </form>
        ) : <p className="muted">This site needs a passcode before it can open. Add APP_PASSCODE in the Vercel project settings, then deploy again.</p>}
      </div>
    </main>
  );
}
