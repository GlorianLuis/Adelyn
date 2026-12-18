"use client";
import { useRef, useState } from "react";
import { backupText, readBackup, readLessons, restore, returningId, type Lessons } from "@/lib/backup/backup";
import { count, dayKey, getState, update, type State } from "@/lib/decks/store";
import { keepLesson, readLesson } from "@/lib/lesson/saved";
import { Dialog } from "../shared/Dialog";

export function BackupDialog({ state, onClose }: { state: State; onClose: () => void }) {
  const [result, setResult] = useState<{ ok: boolean; message: string }>();
  const picker = useRef<HTMLInputElement>(null);

  async function download() {
    const lessons: Lessons = {};
    let missing = 0;
    for (const d of state.decks) {
      const text = d.lesson ? await readLesson(d.id) : "";
      if (text) lessons[d.id] = text; else if (d.lesson) missing++;
    }
    const url = URL.createObjectURL(new Blob([backupText(state, lessons)], { type: "application/json" }));
    const link = Object.assign(document.createElement("a"), { href: url, download: `adelyn-backup-${dayKey()}.json` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setResult({ ok: true, message: `Backup downloaded. Keep it somewhere safe.${missing ? ` ${count(missing, "lesson")} couldn’t be added, because this device doesn’t have the text.` : ""}` });
  }
  async function open(file?: File) {
    if (!file) return;
    const text = await file.text().catch(() => "");
    const backup = readBackup(text);
    if (picker.current) picker.current.value = "";
    if (!backup) return setResult({ ok: false, message: "That isn’t an Adelyn backup, or it’s damaged." });
    const { deleted } = getState();
    for (const [id, lesson] of Object.entries(readLessons(text))) await keepLesson(returningId(id, deleted), lesson);
    const saved = update(() => restore(getState(), backup));
    setResult(saved ? { ok: true, message: `Restored ${count(backup.decks.length, "deck")}${backup.events.length ? ` and ${count(backup.events.length, "event")}` : ""}.` } : { ok: false, message: "This browser is out of space, so the restored decks won’t be kept." });
  }

  return (
    <Dialog title="Backup" kind="sheet" onClose={onClose}>
      <p className="muted">A backup has all your decks, lessons, scores, streak days and calendar events. Restoring adds them to what’s here, and nothing gets replaced.</p>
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
