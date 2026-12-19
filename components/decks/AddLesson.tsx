"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { addDeck, type Deck } from "@/lib/decks/store";
import { subjectsOf } from "@/lib/subjects/subjects";
import { ACCEPTS, prepare } from "@/lib/lesson/prepare";
import { readLesson } from "@/lib/lesson/saved";
import { readLines, type Progress } from "@/lib/quiz/progress";
import { react } from "@/lib/settings/feedback";
import { getKey } from "@/lib/settings/key";
import { KeyDialog } from "../settings/KeyDialog";
import { Select } from "../shared/Select";
import { SubjectField } from "../subjects/SubjectField";
import { MakingQuiz } from "./MakingQuiz";
import "./styles/decks.css";
import "../subjects/styles/subjects.css";

type Problem = { field: "title" | "text" | "send"; message: string };

const styles = [{ value: "both", label: "Both" }, { value: "choice", label: "Multiple choice" }, { value: "typed", label: "Type the answer" }];

const start: Progress = { step: "read", drafted: 0, expect: 0, words: 0, reading: false, waiting: false };

/** "from" is a deck whose lesson is used again, so nothing has to be uploaded twice. */
export function AddLesson({ decks, hasServerKey, from, onMessage }: { decks: Deck[]; hasServerKey: boolean; from?: Deck; onMessage: (message: string) => void }) {
  const [problem, setProblem] = useState<Problem>();
  const [style, setStyle] = useState("both");
  const [subject, setSubject] = useState(from?.subject ?? "");
  const [names, setNames] = useState<string[]>([]);
  // Asks for a key as soon as this opens, so nobody fills in a lesson and then gets stopped.
  const [askKey, setAskKey] = useState<{ problem?: string; thenMake: boolean } | undefined>(() => (hasServerKey || getKey() ? undefined : { thenMake: false }));
  const [progress, setProgress] = useState<Progress>(start);
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const [again] = useState(from);
  useEffect(() => {
    if (!again) return;
    void readLesson(again.id).then((text) => {
      const box = form.current?.querySelector<HTMLTextAreaElement>("[name=text]");
      if (text && box && !box.value) box.value = text;
      else if (!text) setProblem({ field: "text", message: "That lesson couldn’t be opened on this device. Paste it or choose the file again." });
    });
  }, [again]);
  const error = (field: Problem["field"]) => <p className="error" role="alert">{problem?.field === field && problem.message}</p>;

  async function make(e: FormEvent) {
    e.preventDefault();
    if (busy || !form.current) return;
    const data = new FormData(form.current);
    const title = String(data.get("title")).trim();
    const chosen = (data.getAll("file") as File[]).filter((f) => f.size > 0);
    const stop = (field: Problem["field"], message: string) => {
      setProblem({ field, message });
      setBusy(false);
      if (field !== "send") form.current?.querySelector<HTMLElement>(`[name=${field}]`)?.focus();
    };
    if (!title) return stop("title", "Give your deck a name.");
    if (!String(data.get("text")).trim() && !chosen.length) return stop("text", "Paste some notes or choose a file.");
    setProblem(undefined);
    if (!hasServerKey && !getKey()) return setAskKey({ thenMake: true });
    setProgress(start);
    setBusy(true);
    let skipped = false;
    try {
      const ready = await prepare(chosen);
      skipped = ready.skipped;
      data.set("text", [String(data.get("text")).trim(), ready.text].filter(Boolean).join("\n\n"));
      data.delete("file");
      for (const f of ready.files) data.append("file", f);
    } catch (problem) { return stop("send", (problem as Error).message); }
    try {
      const res = await fetch("/api/quiz", { method: "POST", body: data, headers: { "x-gemini-key": getKey() } });
      const body = !res.body ? undefined : res.headers.get("Content-Type")?.includes("ndjson") ? await readLines(res.body, setProgress) : await res.json().catch(() => undefined);
      if (body && "needsKey" in body && body.needsKey) { setBusy(false); return setAskKey({ problem: body.error, thenMake: true }); }
      if (!body || !("questions" in body)) return stop("send", body?.error ?? "Your questions couldn’t be made. Try again in a moment.");
      react("done");
      const { id, saved } = await addDeck(title, body.questions, body.lesson, subject);
      if (!saved) onMessage("This browser is out of space, so this deck won’t be kept after you close it.");
      else if (body.partial) onMessage("Part of this lesson couldn’t be covered. For full coverage, delete this deck and try again later.");
      else if (skipped) onMessage("The text was covered, but some pictures were left out because there were too many or they were too big.");
      if (location.hash.startsWith("#/add")) location.hash = `#/deck/${id}`;
    } catch { stop("send", "The connection dropped. Check your internet and try again."); }
  }

  return <>
    <h1>{again ? "New Questions" : "Add Lesson"}</h1>
    {again && !busy && <p className="muted">This makes a new deck from the same lesson. {again.name} stays as it is.</p>}
    {busy && <MakingQuiz progress={progress} />}
    <form ref={form} onSubmit={make} noValidate hidden={busy}>
      <label className="field" htmlFor="title">Deck name</label>
      <input id="title" name="title" type="text" maxLength={60} defaultValue={again && `${again.name.slice(0, 54)} (new)`} placeholder="Biology chapter 3" aria-invalid={problem?.field === "title"} />
      {error("title")}
      <SubjectField subjects={subjectsOf(decks)} value={subject} onChange={setSubject} />
      <label className="field" htmlFor="text">Lesson text</label>
      <textarea id="text" name="text" placeholder="Paste your notes here" aria-invalid={problem?.field === "text"} />
      {error("text")}
      <label className="field" htmlFor="file">Or choose files</label>
      <input id="file" name="file" type="file" multiple accept={ACCEPTS} onChange={(e) => setNames([...(e.target.files ?? [])].map((f) => f.name))} aria-describedby="file-help" />
      {names.length > 1 && <ul className="file-names small">{names.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      <p id="file-help" className="muted small">PDF, Word, PowerPoint, photos or text. You can pick several for one deck.</p>
      <Select label="Question style" name="style" options={styles} value={style} onChange={setStyle} />
      {error("send")}
      <div className="center"><button className="primary">Make My Quiz</button></div>
    </form>
    {askKey && <KeyDialog problem={askKey.problem} onClose={() => setAskKey(undefined)} onSaved={() => {
      setAskKey(undefined);
      if (askKey.thenMake) form.current?.requestSubmit();
    }} />}
  </>;
}
