"use client";
import { useState } from "react";
import { LONGEST_NAME } from "@/lib/subjects/subjects";
import { Select } from "../shared/Select";

/** Can't be a subject's name, since names are trimmed. */
const NEW = " new";

/** Picks a subject that's in use, or names a new one. With none in use yet, it's only the box. */
export function SubjectField({ subjects, value, onChange }: { subjects: string[]; value: string; onChange: (name: string) => void }) {
  const [adding, setAdding] = useState(!subjects.length);
  const box = (
    <input id="new-subject" type="text" autoComplete="off" maxLength={LONGEST_NAME} placeholder="Anatomy" value={value} autoFocus={adding && subjects.length > 0}
      aria-label={subjects.length ? "New subject’s name" : undefined} onChange={(e) => onChange(e.target.value)} />
  );
  if (!subjects.length) return <><label className="field" htmlFor="new-subject">Subject (optional)</label>{box}</>;
  return (
    <div className="subject-field">
      <Select label="Subject (optional)" options={[{ value: "", label: "None" }, ...subjects.map((s) => ({ value: s, label: s })), { value: NEW, label: "New subject" }]}
        value={adding ? NEW : value} onChange={(choice) => { setAdding(choice === NEW); onChange(choice === NEW ? "" : choice); }} />
      {adding && box}
    </div>
  );
}
