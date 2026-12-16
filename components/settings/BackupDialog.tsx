"use client";
import { useRef, useState } from "react";
import { backupText, readBackup, restore } from "@/lib/backup/backup";
import { count, dayKey, getState, update, type State } from "@/lib/decks/store";
import { Dialog } from "../shared/Dialog";

export function BackupDialog({ state, onClose }: { state: State; onClose: () => void }) {
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const picker = useRef<HTMLInputElement>(null);

  function download() {
    const url = URL.createObjectURL(new Blob([backupText(state)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `adelyn-backup-${dayKey()}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setResult({ ok: true, message: "Backup downloaded. Keep it somewhere safe." });
  }
  async function open(file?: File) {
    if (!file) return;
    const backup = readBackup(await file.text().catch(() => ""));
    if (picker.current) picker.current.value = "";
    if (!backup) return setResult({ ok: false, message: "That isn’t an Adelyn backup, or it’s damaged." });
    const saved = update(() => restore(getState(), backup));
    setResult(saved ? { ok: true, message: `Restored ${count(backup.decks.length, "deck")}.` } : { ok: false, message: "This browser is out of space, so the restored decks won’t be kept." });
  }

  return (
    <Dialog title="Backup" kind="sheet" onClose={onClose}>
      <p className="muted">A backup has all your decks, scores and streak days. Restoring adds them to what’s here, and nothing gets replaced.</p>
      <div className="backup-actions">
        <button className="primary" onClick={download}>Download Backup</button>
        <button className="secondary" onClick={() => picker.current?.click()}>Restore From File</button>
        <input ref={picker} type="file" accept=".json,application/json" hidden aria-label="Backup file" onChange={(e) => open(e.target.files?.[0])} />
      </div>
      <p role="status" className={result?.ok ? "good" : "error"}>{result?.message}</p>
      <div className="dialog-actions"><button className="text-button" onClick={onClose}>Close</button></div>
    </Dialog>
  );
}
